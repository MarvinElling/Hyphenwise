// Gemeinsame Abbildung der Docs-API für die REST-Probe und den Add-on-Server.
// Die Indizes beziehen sich auf den unveränderten Hauptteil des ausgewählten Tabs.
"use strict";

function textOfRuns_(elements) {
  return elements.map((e) => (e.textRun ? e.textRun.content : "")).join("");
}

/** Apps-Script-Ausrichtung zu einem REST-Wert (null, wenn nicht gesetzt). */
const DOCS_ALIGN_ = { START: "LEFT", JUSTIFIED: "JUSTIFY", CENTER: "CENTER", END: "RIGHT" };

/**
 * @param {object} doc  Antwort von documents.get (Feld content)
 * @returns {{snapshot: object, startIndex: number[]}}
 */
function buildDocsSnapshot_(doc) {
  const tab = doc.tabs ? doc.tabs[0].documentTab : doc;
  const style = tab.documentStyle;
  const pageWidth = style.pageSize.width.magnitude;
  const marginRight = style.marginRight.magnitude;
  const paragraphs = [];
  const startIndex = [];
  const blocks = [];
  let footnote = 0;
  let tables = 0;

  // Auch verschachtelte Tabellen in Verzeichnissen bleiben ausgeschlossen.
  function visit(content, inTable, inToc) {
    for (const el of content) {
      if (el.table) {
        tables++;
        for (const row of el.table.tableRows) for (const cell of row.tableCells) visit(cell.content, true, inToc);
        continue;
      }
      if (el.tableOfContents) { visit(el.tableOfContents.content, false, true); continue; }
      if (!el.paragraph) continue;
      const p = el.paragraph;
      const ps = p.paragraphStyle || {};
      let raw = textOfRuns_(p.elements);
      if (raw.endsWith("\n")) raw = raw.slice(0, -1);
      const item = { key: paragraphs.length, text: raw, skip: inToc ? "inhaltsverzeichnis" : null };
      // Absatzteile wie in Apps Script: aufeinanderfolgende Textläufe bilden ein Text-Element
      let align = "";
      let children = 0;
      let lastWasText = false;
      for (const e of p.elements) {
        if (e.textRun) {
          if (e.textRun.textStyle?.link) item.skip = item.skip || "link";
          let c = e.textRun.content;
          if (c.endsWith("\n")) c = c.slice(0, -1);
          align += c;
          if (!lastWasText) children++;
          lastWasText = true;
          continue;
        }
        lastWasText = false;
        children++;
        if (e.footnoteReference) { footnote++; align += String(footnote); }
        else align += "\uFFFC";
        if (!item.skip) item.skip = "nicht-nur-text";
      }
      item.alignText = align;
      if (children > 1 && !item.skip) item.skip = "mehrere-textteile";
      if (/[\r\n\u000b]/.test(item.text)) item.skip = item.skip || "zeilenumbruch";
      if (ps.direction === "RIGHT_TO_LEFT") item.skip = item.skip || "ausrichtung";
      const named = ps.namedStyleType || "NORMAL_TEXT";
      if (named !== "NORMAL_TEXT") item.skip = item.skip || "ueberschrift";
      item.alignment = ps.alignment ? DOCS_ALIGN_[ps.alignment] || ps.alignment : "null";
      if (item.alignment !== "null" && item.alignment !== "LEFT" && item.alignment !== "JUSTIFY") item.skip = item.skip || "ausrichtung";
      if (!inTable) item.rightEdge = pageWidth - marginRight - (ps.indentEnd && ps.indentEnd.magnitude ? ps.indentEnd.magnitude : 0);
      item.inTable = inTable;
      paragraphs.push(item);
      startIndex.push(el.startIndex);
      blocks.push(el);
    }
  }

  visit(tab.body.content, false, false);
  return { snapshot: { paragraphs, pageWidth, marginRight, tables, tabs: doc.tabs ? doc.tabs.length : 1, tabId: null }, startIndex, blocks };
}

if (typeof module === "object" && module.exports) module.exports = { buildSnapshot: buildDocsSnapshot_ };
