// Begrenztes Modell der benötigten Apps-Script-Dienste. Führt den echten Code.gs
// aus. Simuliert weder Cloud-Latenz noch Googles Formatierungs- oder Rechteverhalten.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const vm = require("node:vm");

function documentApp(source = [{ text: "Arzneimittel" }], code) {
  const state = {
    id: "synthetic-copy", tabId: "t.0", busy: false, ranges: [], journal: null,
    width: 595, margin: 72, edits: 0, deletions: 0, parallel: false,
  };
  const body = {
    getPageWidth: () => state.width, getMarginRight: () => state.margin,
    getType: () => "BODY_SECTION", getAttributes: () => ({}), getTables: () => [],
    getParagraphs: () => paragraphs, getChildIndex: p => paragraphs.indexOf(p),
    getText: () => paragraphs.map(p => p.getText()).join("\n"),
  };
  const paragraphs = source.map(item => {
    const children = [];
    const p = {
      getText: () => children.map(c => c.getText()).join(""),
      getAttributes: () => ({}), getHeading: () => item.skip === "ueberschrift" ? "HEADING1" : "NORMAL",
      getAlignment: () => item.alignment || "LEFT", getParent: () => body,
      getType: () => "PARAGRAPH", getChild: i => children[i], getNumChildren: () => children.length,
      getChildIndex: el => children.indexOf(el),
      getIndentEnd: () => item.rightEdge ? state.width - state.margin - item.rightEdge : 0,
    };
    function text(value) {
      const t = {
        value, getText: () => t.value, getType: () => "TEXT", getParent: () => p,
        asText: () => t, getTextAttributeIndices: () => [0],
        getAttributes: () => ({ FONT_SIZE: state.fontSize || 11, LINK_URL: item.url || null }),
      };
      return t;
    }
    if (item.skip === "nicht-nur-text") {
      const i = Array.from(item.text).findIndex((ch, index) => ch !== item.alignText[index]);
      const at = i === -1 ? item.text.length : i;
      children.push(text(item.text.slice(0, at)), { getText: () => "", getType: () => "FOOTNOTE" },
        text(item.text.slice(at)));
    } else children.push(text(item.text));
    return p;
  });
  const tab = {
    getBody: () => body,
    getNamedRanges: name => state.ranges.filter(r => !name || name === r.name)
      .map(r => ({ getName: () => r.name })),
  };
  const doc = {
    getId: () => state.id,
    getTabs: () => [{ getId: () => state.tabId, getChildTabs: () => state.parallel ? [{}] : [],
      asDocumentTab: () => tab }],
    getAs: type => {
      if (type !== "application/pdf") throw new Error("Falscher Export");
      return { getBytes: () => state.pdf() };
    },
  };
  const props = {
    getProperty: () => state.journal,
    setProperty: (_, v) => { state.journal = v; },
    deleteProperty: () => { state.journal = null; },
  };
  const account = new Map(), files = new Map();
  const userProps = {
    getProperties: () => Object.fromEntries(account),
    getProperty: k => account.get(k) ?? null,
    setProperty: (k, v) => account.set(k, v),
    deleteProperty: k => account.delete(k),
  };
  let userBusy = false;
  const userLock = () => ({
    tryLock: () => !state.userBusy && !userBusy && (userBusy = true),
    releaseLock: () => { userBusy = false; },
  });
  const lock = () => ({
    tryLock: () => !state.busy && (state.busy = true), releaseLock: () => { state.busy = false; },
  });
  // Docs liefert UTF-16-Indizes einschließlich Absatzende. Der zweite Editor kann
  // genau zwischen documents.get und der Revisionsprüfung eingreifen.
  state.version = 1;
  state.batches = [];
  const revision = () => state.id + "-v" + state.version;
  function contents(values) {
    let index = 1;
    return values.map((value, i) => {
      const startIndex = index, item = source[i];
      const textStyle = { fontSize: { magnitude: state.fontSize || 11 } };
      if (item.url) textStyle.link = { url: item.url };
      const paragraphStyle = {
        namedStyleType: item.skip === "ueberschrift" ? "HEADING1" : "NORMAL_TEXT",
        alignment: item.alignment, indentEnd: { magnitude: item.rightEdge ? state.width - state.margin - item.rightEdge : 0 },
      };
      const elements = [];
      function run(content) {
        const startIndex = index;
        index += content.length;
        elements.push({ startIndex, endIndex: index, textRun: { content, textStyle } });
      }
      if (item.skip === "nicht-nur-text") {
        run(paragraphs[i].getChild(0).getText());
        elements.push({ startIndex: index, endIndex: ++index, footnoteReference: {} });
        run(paragraphs[i].getChild(2).getText() + "\n");
      } else run(value + "\n");
      return { startIndex, endIndex: index, paragraph: { paragraphStyle, elements } };
    });
  }
  const texts = () => paragraphs.map(p => p.getText());
  function docsGet(id) {
    const content = contents(texts()), namedRanges = {};
    for (const r of state.ranges) {
      const i = paragraphs.indexOf(r.text.getParent());
      const startIndex = content[i].startIndex + r.at;
      const group = namedRanges[r.name] ??= { namedRanges: [] };
      group.namedRanges.push({ name: r.name, namedRangeId: r.id, ranges: [{
        tabId: r.tabId || state.tabId, startIndex, endIndex: startIndex + (r.whole ? 10 : 1) + (r.growth || 0),
        segmentId: r.segmentId,
      }] });
    }
    const documentStyle = { pageSize: { width: { magnitude: state.width } }, marginRight: { magnitude: state.margin } };
    const tab = { tabId: state.tabId, documentTab: { body: { content }, namedRanges, documentStyle } };
    return { documentId: id, revisionId: revision(), tabs: state.parallel ? [tab,{}] : [tab] };
  }
  function batchUpdate(batch, id) {
    state.batches.push(batch);
    if (state.beforeBatch) state.beforeBatch(batch);
    if (id !== state.id || batch.writeControl?.requiredRevisionId !== revision()) throw Error("Revision mismatch");
    const values = texts(), layout = contents(values);
    let marks = state.ranges.map(r => ({ ...r, index: layout[paragraphs.indexOf(r.text.getParent())].startIndex + r.at }));
    let inserted = 0, deleted = 0;
    const replies = batch.requests.map((req, n) => {
      if (state.failAt === n) throw Error("Invalid request");
      if (req.deleteNamedRange) {
        const { namedRangeId, tabsCriteria } = req.deleteNamedRange;
        if (tabsCriteria?.tabIds?.[0] !== state.tabId || !marks.some(r => r.id === namedRangeId)) throw Error("Range");
        marks = marks.filter(r => r.id !== namedRangeId);
        return {};
      }
      const range = req.insertText?.location || req.createNamedRange?.range || req.deleteContentRange?.range;
      const index = range.index ?? range.startIndex;
      if (range.tabId !== state.tabId || (!req.insertText && range.endIndex !== index + 1)) throw Error("Tab");
      const blocks = contents(values), key = blocks.findLastIndex(x => x.startIndex <= index);
      const at = index - blocks[key].startIndex, s = values[key];
      if (req.insertText) {
        if (req.insertText.text !== "-" || at <= 0 || at >= s.length) throw Error("Insert");
        values[key] = s.slice(0, at) + "-" + s.slice(at);
        for (const m of marks) if (m.index >= index) m.index++;
        inserted++;
      } else if (req.createNamedRange) {
        if (state.markError || s[at] !== "-") throw Error("Range");
        const id = crypto.randomUUID();
        marks.push({ id, index, name: req.createNamedRange.name });
        return { createNamedRange: { namedRangeId: id } };
      } else {
        if (s[at] !== "-" || marks.some(m => m.index === index)) throw Error("Delete");
        values[key] = s.slice(0, at) + s.slice(at + 1);
        for (const m of marks) if (m.index > index) m.index--;
        deleted++;
      }
      return {};
    });
    const blocks = contents(values);
    values.forEach((value,i) => { if (paragraphs[i].getText() !== value) paragraphs[i].getChild(0).value = value; });
    state.ranges = marks.map(r => {
      const key = blocks.findLastIndex(b => b.startIndex <= r.index);
      return { ...r, at: r.index - blocks[key].startIndex, text: paragraphs[key].getChild(0) };
    });
    state.edits += inserted;
    state.deletions += deleted;
    state.version++;
    const response = { documentId: id, writeControl: { requiredRevisionId: revision() }, replies };
    if (state.afterBatch) state.afterBatch(response);
    return response;
  }
  const api = {
    DocumentApp: { getActiveDocument: () => doc, Attribute: { LINK_URL: "LINK_URL" },
      ElementType: { TEXT: "TEXT", FOOTNOTE: "FOOTNOTE", BODY_SECTION: "BODY_SECTION" },
      ParagraphHeading: { NORMAL: "NORMAL" } },
    LockService: { getDocumentLock: lock, getUserLock: userLock },
    PropertiesService: { getDocumentProperties: () => props, getUserProperties: () => userProps },
    Drive: { Files: {
      get: id => files.get(id) || { id, name: "Quelle", mimeType: api.DOC_MIME_, trashed: false, capabilities: { canCopy: true } },
      copy(metadata, source, options) {
        const id = crypto.randomUUID();
        files.set(id, { ...metadata, source, options, id, shared: false, ownedByMe: true, trashed: false,
          mimeType: api.DOC_MIME_, capabilities: { canEdit: true } });
        return { id };
      },
      create(metadata, blob, options) {
        const id=crypto.randomUUID();
        const stored={...metadata,id,ownedByMe:true,shared:false,trashed:false,options,blob,
          sha256Checksum:crypto.createHash("sha256").update(blob.bytes).digest("hex")};
        files.set(id,stored);
        return stored;
      },
      list: ({q}) => ({ files: [...files.values()].filter(f => q.includes(f.appProperties.hwJob || f.appProperties.hwPdf)) }),
    } },
    Docs: { Documents: { get: docsGet, batchUpdate } },
    Utilities: { getUuid: crypto.randomUUID, DigestAlgorithm: { SHA_256: "SHA-256" },
      newBlob: (bytes,mimeType,name) => ({bytes,mimeType,name}),
      Charset: { UTF_8: "UTF-8" }, base64Encode: bytes => Buffer.from(bytes).toString("base64"),
      computeDigest: (_, str) => [...crypto.createHash("sha256").update(str).digest()] },
  };
  if (!code) api.buildDocsSnapshot_ = require("../src/docs-snapshot.js").buildSnapshot;
  vm.runInNewContext(code || fs.readFileSync(path.join(__dirname, "../addon/Code.gs"), "utf8"), api);
  function allow() {
    api.TEST_SOURCES_ = [api.hash_(state.id)];
    const result = api.createWorkingCopy("first");
    if (!result.url) throw new Error(result.message);
    state.id = result.url.split("/")[5];
  }
  function guard() {
    const s = api.getSnapshot();
    return { tabId: s.tabId, proof: s.proof, confirm: true };
  }
  function set(offsets = [3, 6, 9], token = guard()) {
    return api.applyHyphens([{ key: 0, expect: paragraphs[0].getText(), offsets }], token);
  }
  return { api, state, tab, body, allow, guard, set, files, account, text: paragraphs[0].getChild(0) };
}
module.exports = { documentApp };
