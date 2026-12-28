// Hyphenwise Stufe 0 – Ablauf der Seitenleiste: Vorprüfung, Setzen, Entfernen.
// Läuft in der Seitenleiste (Browser) und in Node (Test mit nachgebautem Server).
// server: asynchrone Funktionen mit den Namen aus Code.gs. libs: Module aus src/ und ein inflate.
// Die Seitenleiste gibt keine Texte, Datei-IDs oder Markierungs-IDs im Testbericht aus.
(function (root) {
  "use strict";

  const SHY = "\u00AD";

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /** zlib-Entpacker des Browsers (FlateDecode im PDF ist das zlib-Format, hier "deflate" genannt). */
  async function browserInflate(data, { maxOutputLength = 16 * 1024 * 1024 } = {}) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate"));
    const reader = stream.getReader(), chunks = [];
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxOutputLength) {
          await reader.cancel();
          throw Error("HW_PDF");
        }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const result = new Uint8Array(size);
    let at = 0;
    for (const chunk of chunks) { result.set(chunk, at); at += chunk.byteLength; }
    return result;
  }

  function countShy(pdf) {
    let n = 0;
    for (const line of pdf.lines) for (const g of line.items) if (g.ch === SHY) n++;
    return n;
  }

  function bump(obj, key, by) {
    obj[key] = (obj[key] || 0) + by;
  }

  /** Text mit Strichen an den Originaloffsets (aufsteigend). */
  function withHyphens(text, hyphens) {
    let out = "", last = 0;
    for (const p of hyphens) { out += text.slice(last, p) + "-"; last = p; }
    return out + text.slice(last);
  }

  // Nur bekannte Meldungen in den kopierbaren Bericht übernehmen.
  const messages = {
    COPY: "Schreiben ist nur in einer bestätigten privaten Arbeitskopie möglich.",
    TABS: "Bitte eine Kopie mit genau einem Tab verwenden.",
    PAGES: "Die Seitenmaße fehlen. Bitte das Format mit Seiten wählen.",
    COLUMNS: "Mehrspaltige Abschnitte werden noch nicht unterstützt.",
    LIMIT: "Die sichere Verarbeitung ist für diese Größe nicht möglich. Bitte ein kürzeres Dokument verwenden.",
    CONFLICT: "Ein anderer oder älterer Lauf wurde erkannt. Kopie prüfen.",
    INTERRUPTED: "Die Änderung ist unvollständig. Diese Kopie verwerfen und neu beginnen.",
    CHANGED: "Die Arbeitskopie wurde zwischenzeitlich geändert. Bitte die Vorprüfung erneut starten.",
    SUGGESTIONS: "Offene Änderungsvorschläge verhindern den sicheren Satz.",
    MARKS: "Markierungen sind nicht eindeutig. Die Kopie nicht weiterverwenden.",
    CONTEXT: "Dokumentzugriff fehlt. Add-on im Dokument neu öffnen.",
    BUSY: "Ein anderer Lauf ist aktiv. Bitte warten.",
    PLAN: "Der Trennplan ist ungültig. Bitte neu prüfen.",
    LANGUAGE: "Das Sprachpaket fehlt oder passt nicht. Bitte Sprache erneut auswählen.",
    WORDS: "In der Schutzliste sind bis zu 500 Wörter mit je 128 Zeichen erlaubt. Bitte nur Buchstaben und Bindestriche verwenden.",
    PDF: "Das PDF konnte nicht sicher geprüft werden.",
  };
  function errText(e) {
    const message = String((e && e.message) || e);
    const code = /\bHW_([A-Z]+)\b/.exec(message);
    if (code && messages[code[1]]) return messages[code[1]];
    if (message === "Zeitüberschreitung" || /^BRAUCHE export-[123]\.pdf$/.test(message)) return message;
    return "Vorgang fehlgeschlagen. Den Status der Arbeitskopie prüfen.";
  }
  const LEFTOVER_MSG = "In der Kopie ist noch ein Lauf gespeichert. Bitte zuerst entfernen.";
  const english = {
    COPY: "Only a verified private working copy can be changed.",
    TABS: "Use a document with a single tab.",
    PAGES: "Select Pages in Page setup before continuing.",
    COLUMNS: "Sections with multiple columns are not supported yet.",
    LIMIT: "This document exceeds the safe processing limit. Use a shorter document.",
    CONFLICT: "An earlier or competing run was found. Check the working copy.",
    INTERRUPTED: "The previous change could not be verified. Start with a new copy.",
    CHANGED: "The working copy changed. Check the document again before applying.",
    SUGGESTIONS: "Resolve open suggestions before hyphenating.",
    MARKS: "The marks cannot be verified. Start with a new copy.",
    CONTEXT: "Access unavailable. Reopen Hyphenwise in the document.",
    BUSY: "Another operation is in progress. Try again shortly.",
    PLAN: "Invalid plan. Check the document again.",
    LANGUAGE: "The language pack is unavailable. Select another language.",
    WORDS: "Enter up to 500 words, each up to 128 characters. Use letters and hyphens only.",
    PDF: "The PDF could not be verified safely.",
  };
  function englishError(message) {
    if (message === LEFTOVER_MSG) return "Remove the previous run first.";
    return english[Object.keys(messages).find(k=>messages[k]===message)] ||
      "Operation failed. Reopen Hyphenwise to check the status of the working copy.";
  }

  function createFlow(server, libs, opts) {
    const options = opts || {};
    const clock = options.clock || (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
    const log = options.log || (() => {});
    const { Align, Planner } = libs;
    const calls = [];
    const state = { before: null, tabId: null, setHyphens: null, guard: null, pdf: null, status: null };
    let previewPlan = null;
    // Frühere Datei-Replays verwenden den kompakten Modus. Die Seitenleiste
    // übergibt die Auswahl explizit vor jeder Vorprüfung und Bestätigung.
    let locale = "de-DE", protectedText = "", profile = "compact", generation = 0;
    let keepCapitals = false;
    function configure(language, words = "", style = "compact", capitals = false) {
      if (language === locale && words === protectedText && profile === style && keepCapitals === capitals) return;
      previewPlan = null;
      generation++;
      keepCapitals = capitals;
      locale = language;
      protectedText = words;
      profile = style;
    }

    // Nur an die lokale Vorschau geben. Nie an einen Diagnosebericht anhängen.
    function suggestions() {
      if (!previewPlan || previewPlan.generation !== generation) return [];
      const entries = new Map();
      for (const {text,plan} of previewPlan.planned) {
        const offsets = new Set(plan.hyphens);
        for (const match of text.matchAll(/\p{L}[\p{L}\p{M}]*/gu)) {
          const word = match[0];
          for (let i=1;i<word.length;i++) if (offsets.has(match.index+i)) {
            const marked = word.slice(0,i) + "-" + word.slice(i);
            if (!entries.has(marked)) entries.set(marked, { word, marked });
          }
        }
      }
      return [...entries.values()].sort((a,b) => a.marked.localeCompare(b.marked,locale));
    }

    async function call(name, ...args) {
      const t0 = clock();
      const res = await server[name](...args);
      calls.push({ name, ms: Math.round(clock() - t0), serverMs: res && typeof res.ms === "number" ? res.ms : undefined, requests: res?.requests });
      return res;
    }

    async function exportAndRead(prepared) {
      const exp = prepared || await call("exportPdf", state.guard);
      const t0 = clock();
      const pdf = await libs.Pdf.readDocsPdf(base64ToBytes(exp.base64), libs.inflate);
      if (!pdf.pages.length || pdf.pages.some((page) => page.unsupported)) throw new Error("HW_PDF");
      return { pdf, status: exp.status, base64: exp.base64, bytes: exp.bytes, readMs: Math.round(clock() - t0) };
    }

    /** Striche, die nicht am Zeilenende stehen (Originaloffsets). */
    function midLine(hyphens, match) {
      const br = new Set(Align.lineBreaks(match));
      return hyphens.filter((p, i) => !br.has(p + i + 1));
    }

    /** Zeilen, die an einem gesetzten Strich enden und nur aus einem Wortteil bestehen. */
    function loneFragments(text, hyphens, match) {
      const fin = withHyphens(text, hyphens);
      const breaks = [0, ...Align.lineBreaks(match), fin.length];
      const ends = new Set(hyphens.map((p, i) => p + i + 1));
      let n = 0;
      for (let k = 0; k + 1 < breaks.length; k++) {
        if (ends.has(breaks[k + 1]) && Planner.loneWord(fin, breaks[k], breaks[k + 1])) n++;
      }
      return n;
    }

    /** Seiten (1-basiert) mit gesetzten Strichen, damit die Sichtprüfung weiß, wo sie suchen muss. */
    function countPages(pages, hyphens, match) {
      hyphens.forEach((p, i) => {
        const end = p + i + 1; // Beginn der Folgezeile im Endtext
        const part = match.lines.find((l) => l.end === end);
        if (part) bump(pages, String(part.line.page + 1), 1);
      });
    }

    function alignAll(snap, pdf, textOf) {
      return Align.alignParagraphs(snap.paragraphs.map((p) => ({ id: "k" + p.key, text: textOf(p) })), pdf.lines);
    }

    async function hasLeftovers(status) {
      const left = status || await call("countLeftovers");
      if (left.blocked) throw new Error("HW_INTERRUPTED");
      return { left, dirty: !!left.stage || left.ranges > 0 || left.probeRanges > 0 };
    }

    /** Die Vorprüfung plant ohne Schreibzugriff und testet den echten PDF-Export. */
    async function runGate() {
      previewPlan = null;
      const rep = await runSet(false, true);
      if (!rep.ok || !rep.hyphensPlanned || !rep.writable) previewPlan = null;
      rep.run = "grundpruefung";
      return rep;
    }

    /** Planung je Absatz am ersten Export; füllt die Zählungen im Bericht. */
    function planAll(rep, snap, pdf, language) {
      const ctx = {
        hyphenator: language.forDocument?.(snap.paragraphs) || language.hyphenator,
        profile: rep.profile, locale: language.locale,
        scales: libs.Layout.calibrate(pdf.lines),
        pdfFonts: pdf.fonts,
      };
      rep.fontCount = Object.keys(ctx.scales).length;
      const align = alignAll(snap, pdf, (p) => p.alignText);
      const planned = [];
      for (const p of snap.paragraphs) {
        if (!p.text.trim()) continue;
        const match = align.get("k" + p.key);
        let r = null;
        let status;
        if (p.skip) status = "ausgelassen:" + p.skip;
        else if (p.text.length > 12000) status = "ausgelassen:laenge";
        else if (language.otherLanguage(p.text)) status = "ausgelassen:sprachmix";
        else if (!match) status = "nicht-zugeordnet";
        else status = (r = Planner.planParagraph({ text: p.text, match, rightEdge: p.rightEdge, alignment: p.alignment }, ctx)).status;
        bump(rep.statuses, status, 1);
        bump(rep.linesByStatus, status, match ? match.lines.length : 0);
        if (p.inTable) bump(rep.tableStatuses, status, 1);
        if (r && typeof r.ideal === "number") rep.ideal += r.ideal;
        if (r?.omitted) rep.omitted += r.omitted;
        if (r?.compactCount) rep.compactCount += r.compactCount;
        if (r && r.userShyLineEnds) rep.userShyLineEnds += r.userShyLineEnds;
        if (r && r.noWidth) rep.noWidth.count += r.noWidth.length;
        if (r && r.status === "geplant") planned.push({ key: p.key, text: p.text, plan: r });
        if (r && /^(nachbau|rand|messung)/.test(r.status)) rep.failed.push({ paragraph: p.key, status, lines: match.lines.length, inTable: !!p.inTable });
      }
      // Wie viel des Dokuments überhaupt nachgerechnet wurde: "Abdeckung" gilt zunächst nur für diese Zeilen
      const sumLines = (pred) => Object.keys(rep.linesByStatus).filter(pred).reduce((s, k) => s + rep.linesByStatus[k], 0);
      rep.linesMatched = sumLines(() => true);
      rep.linesPassedGate = sumLines((k) => k === "geplant" || k === "keine-trennung");
      rep.linesNotPlanned = sumLines((k) => k !== "geplant" && k !== "keine-trennung" && !k.startsWith("ausgelassen:"));
      rep.paragraphsUnmatched = rep.statuses["nicht-zugeordnet"] || 0;
      return planned;
    }

    function inspectTypesetting(summary, offsets, match) {
      const stats = Planner.typography.inspect(offsets, match);
      summary.longestRun = Math.max(summary.longestRun || 0, stats.longest);
      summary.pageEnds = (summary.pageEnds || 0) + stats.pageEnds.length;
      return stats;
    }

    /** Prüft die behaltenen Striche aller geschriebenen Absätze an einem Export. */
    function repairPage(x, keep, pageEnds, match) {
      const subset = new Set(x.plan.repair(keep, pageEnds, match.lines));
      return { x, keep: keep.filter(p => subset.has(p)), drop: keep.filter(p => !subset.has(p)) };
    }

    function checkFinal(snap, pdf, live, repairs) {
      const byKey = new Map(live.map((x) => [x.key, x]));
      const align = alignAll(snap, pdf, (p) => (byKey.has(p.key) ? withHyphens(p.text, byKey.get(p.key).kept) : p.alignText));
      const fin = { hyphens: 0, hyphensVerified: 0, midLine: 0, loneFragment: 0, unmatched: 0, pages: {}, longestRun: 0, pageEnds: 0 };
      for (const x of live) {
        const match = align.get("k" + x.key);
        fin.hyphens += x.kept.length;
        // Nicht wiedergefunden: zählt nicht als bestätigt, auch wenn Export 2 ihn noch bestätigt hatte
        if (!match) { fin.unmatched++; x.verified = 0; continue; }
        const stats = inspectTypesetting(fin, x.kept, match);
        if (repairs && stats.pageEnds.length) repairs.push(repairPage(x, x.kept, stats.pageEnds, match));
        const mid = midLine(x.kept, match).length;
        fin.midLine += mid;
        fin.loneFragment += loneFragments(x.text, x.kept, match);
        fin.hyphensVerified += x.kept.length - mid;
        x.verified = x.kept.length - mid;
        countPages(fin.pages, x.kept, match);
      }
      return fin;
    }

    /** Kriterien 2 bis 4: messen, planen, einmal schreiben, prüfen, bei Abweichung zurücknehmen. */
    async function runSet(confirmed, preview) {
      const current = generation;
      state.pdf = null;
      state.status = null;
      const start = calls.length;
      const t0 = clock();
      const rep = {
        run: "setzen", stage: "start", profile, omitted: 0, compactCount: 0, statuses: {}, linesByStatus: {}, tableStatuses: {},
        ideal: 0, userShyLineEnds: 0, noWidth: { count: 0, fonts: {} }, failed: [], hyphensPlanned: 0, warnings: [],
      };
      let left0 = null, exportedStatus = null;
      let planned = [];
      try {
        let snap;
        if (!preview && options.requireGuard) {
          if (confirmed !== true) throw new Error("HW_COPY");
          if (!previewPlan || current !== previewPlan.generation) throw new Error("HW_CHANGED");
          ({ snap, planned, left0 } = previewPlan);
          Object.assign(rep, previewPlan.metrics, { reusedPlan: true });
          previewPlan = null;
          state.guard = { tabId: snap.tabId, proof: snap.proof, confirm: true };
        } else {
          if (!["balanced", "compact"].includes(profile)) throw new Error("HW_PLAN");
          const language = libs.Languages.select(locale, protectedText, keepCapitals);
          rep.locale = language.locale;
          rep.patterns = language.source;
          rep.stage = "lesen";
          log("Absätze und Seitenumbruch lesen …");
          if (options.requireGuard) snap = await call("getSnapshot", true);
          const pre = await hasLeftovers(snap?.status);
          left0 = pre.left;
          if (pre.dirty) return Object.assign(rep, { error: LEFTOVER_MSG, refused: true });
          if (!snap) snap = await call("getSnapshot");
          Object.assign(rep, { tabs: snap.tabs, tables: snap.tables, pageWidth: snap.pageWidth, marginRight: snap.marginRight });
          if (snap.tabs > 1) throw new Error("HW_TABS");
          rep.writable = snap.writable === true;
          if (options.requireGuard && (!snap.tabId || !snap.proof || snap.tabs !== 1)) throw new Error("HW_CONTEXT");
          state.guard = { tabId: snap.tabId, proof: snap.proof, confirm: confirmed === true };
          state.before = snap.paragraphs.map((p) => p.alignText);
          state.tabId = snap.tabId;
          rep.stage = "export1";
          log("Export 1 lesen …");
          const first = await exportAndRead(snap.pdf);
          delete snap.pdf;
          Object.assign(rep, { pages: first.pdf.pages.length, unsupportedPages: first.pdf.pages.filter((p) => p.unsupported).length, pdfBytes: first.bytes, readMs: first.readMs, linesTotal: first.pdf.lines.length });
          rep.stage = "planen";
          log("Planen …");
          const tPlan = clock();
          if (current !== generation) throw new Error("HW_CHANGED");
          planned = planAll(rep, snap, first.pdf, language);
          rep.planMs = Math.round(clock() - tPlan);
          rep.paragraphsPlanned = planned.length;
          rep.hyphensPlanned = planned.reduce((s, x) => s + x.plan.hyphens.length, 0);
          if (rep.hyphensPlanned > 2000) throw new Error("HW_LIMIT");
          if (preview && options.requireGuard) {
            // Nur im Arbeitsspeicher dieser Seitenleiste. Der Server gleicht beim
            // Schreiben die Revision dieses Plans erneut mit der Docs-API ab.
            previewPlan = { generation: current, snap, planned, left0, metrics: { ...rep } };
          }
          if (preview || !planned.length) { rep.stage = "fertig"; return rep; }
        }

        rep.stage = "schreiben";
        log("Schreiben: " + rep.hyphensPlanned + " Striche …");
        const applied = await call("applyHyphens", planned.map((x) => ({ key: x.key, expect: x.text, offsets: x.plan.hyphens })), state.guard);
        if (options.requireGuard && (!applied.guard || !applied.guard.runId || !applied.guard.proof ||
            applied.guard.tabId !== state.tabId)) throw new Error("HW_MARKS");
        state.guard = applied.guard || null;
        Object.assign(rep, { applied: applied.applied, applySkipped: applied.skipped.length, applyFailed: (applied.failed || []).length });
        const allIds = planned.flatMap(x => applied.ids[x.key] || []);
        if (!rep.applyFailed && !rep.applySkipped && (rep.applied !== rep.hyphensPlanned ||
          planned.some(x => (applied.ids[x.key] || []).length !== x.plan.hyphens.length) ||
          allIds.some(id => typeof id !== "string" || !id) || new Set(allIds).size !== rep.applied)) throw new Error("HW_MARKS");
        const notLive = new Set(applied.skipped.concat((applied.failed || []).map((f) => f.key)));
        const live = planned.filter((x) => !notLive.has(x.key));
        const liveByKey = new Map(live.map((x) => [x.key, x]));
        // Teilweise geschriebene Absätze: ihre Striche haben Bereiche und werden zurückgenommen
        let dropIds = [];
        const rangeId = (x, p) => applied.ids[x.key][x.plan.hyphens.indexOf(p)];
        for (const f of applied.failed || []) dropIds.push(...(applied.ids[f.key] || []));

        rep.stage = "export2";
        log("Export 2 prüfen …");
        const second = await exportAndRead();
        let finalPdf = second.base64;
        exportedStatus = second.status;
        rep.finalPages = second.pdf.pages.length;
        const align2 = alignAll(snap, second.pdf, (p) => (liveByKey.has(p.key) ? liveByKey.get(p.key).plan.finalText : p.alignText));
        const v2 = { paragraphs: live.length, ok: 0, keep: 0, drop: 0, midLine: 0, loneFragment: 0, unmatched: 0, longestRun: 0, pageEnds: 0 };
        const pages = {};
        for (const x of live) {
          const match = align2.get("k" + x.key);
          const v = Planner.verify(x.plan, match);
          if (match) {
            const stats = inspectTypesetting(v2, x.plan.hyphens, match);
            if (rep.profile === "balanced" && stats.pageEnds.length) {
              const fix = repairPage(x, v.keep, stats.pageEnds, match);
              v.drop.push(...fix.drop);
              v.keep = fix.keep;
              v.ok = false;
            }
          }
          if (v.ok) v2.ok++;
          if (!match) v2.unmatched++;
          else v2.loneFragment += loneFragments(x.text, x.plan.hyphens, match);
          v2.keep += v.keep.length;
          v2.drop += v.drop.length;
          v2.midLine += v.midLine.length;
          for (const h of v.drop) dropIds.push(rangeId(x, h));
          x.kept = v.keep;
          x.verified = v.keep.length;
          if (match) countPages(pages, x.kept, match);
        }
        rep.verify = v2;
        rep.final = { hyphens: v2.keep, hyphensVerified: v2.keep, midLine: v2.midLine, loneFragment: v2.loneFragment, unmatched: v2.unmatched, pages, longestRun: v2.longestRun, pageEnds: v2.pageEnds };
        // Höchstens zwei weitere Korrekturen bei verschobenen Seitenenden.
        // Jeder Durchgang entfernt nur eigene Bereiche und liest ein neues PDF.
        const maxPasses = rep.profile === "balanced" ? 3 : 1;
        for (let pass = 1; dropIds.length && pass <= maxPasses; pass++) {
          rep.stage = "ruecknahme";
          log("Zurücknehmen: " + dropIds.length + " Striche …");
          const rb = await call("removeHyphens", dropIds, state.guard);
          state.guard = rb.guard || null;
          if (!rep.rollback) rep.rollback = { asked: 0, removed: 0, notHyphen: 0 };
          rep.rollback.asked += dropIds.length;
          rep.rollback.removed += rb.removed;
          rep.rollback.notHyphen += rb.notHyphen;
          rep.rollbackIncomplete = rb.removed !== dropIds.length || rb.notHyphen > 0;
          rep.stage = "export" + (pass + 2);
          log("Export " + (pass + 2) + " prüfen …");
          const next = await exportAndRead();
          const repairs = pass < maxPasses ? [] : null;
          const fin = rep.final = checkFinal(snap, next.pdf, live, repairs);
          finalPdf = next.base64;
          exportedStatus = next.status;
          rep.finalPages = next.pdf.pages.length;
          if (!repairs?.length || rep.rollbackIncomplete || fin.unmatched || fin.loneFragment ||
              fin.midLine || fin.longestRun > Planner.typography.LIMIT || v2.unmatched) break;
          dropIds = [];
          for (const { x, keep, drop } of repairs) {
            for (const p of drop) dropIds.push(rangeId(x, p));
            x.kept = keep;
          }
        }
        state.pdf = finalPdf;
        rep.stage = "fertig";
      } catch (e) {
        rep.error = errText(e);
      } finally {
        await finishSet(rep, start, t0, left0, planned, preview, exportedStatus);
        if (rep.ok !== true || preview) state.pdf = null;
      }
      return rep;
    }

    async function finishSet(rep, start, t0, left0, planned, preview, exportedStatus) {
      try {
        const left1 = exportedStatus || await call("countLeftovers");
        if (left1.proof && left1.proof !== state.guard?.proof) throw new Error("HW_CHANGED");
        if (preview && !rep.error) state.status = left1;
        if (left1.blocked) throw new Error("HW_INTERRUPTED");
        rep.rangesNow = left1.ranges;
        rep.probeRangesNow = left1.probeRanges;
        if (left0) rep.softHyphensAdded = left1.softHyphens - left0.softHyphens;
      } catch (e) {
        rep.leftoverError = errText(e);
      }
      const f = rep.final;
      if (!rep.refused && !preview) state.setHyphens = f ? f.hyphens : 0;
      // Die Idealzahl ist der Umbruch ohne Sicherheitsabstand, kein Höchstwert: Mit Abstand können in einem
      // Absatz auch mehr Zeilen an einem Strich enden. Jeder Absatz zählt darum höchstens mit seiner
      // Idealzahl, die Abdeckung misst nur Verluste und bleibt bei höchstens 100 %.
      const verified = f ? planned.reduce((s, x) => s + Math.min(x.verified || 0, x.plan.ideal), 0) : 0;
      rep.idealCounted = verified;
      // Abdeckung (a): nur nachgerechnete Absätze; (b): hochgerechnet auf alle zugeordneten Fließtextzeilen
      rep.coverage = rep.ideal ? Math.round((1000 * verified) / rep.ideal) / 10 : null;
      const scale = rep.linesPassedGate ? (rep.linesPassedGate + rep.linesNotPlanned) / rep.linesPassedGate : null;
      rep.coverageEstimate = rep.ideal && scale ? Math.round((1000 * verified) / (rep.ideal * scale)) / 10 : null;
      if (rep.profile === "balanced") {
        rep.coverage = rep.coverageEstimate = null;
        rep.verifiedShare = f && rep.hyphensPlanned ? f.hyphensVerified / rep.hyphensPlanned : null;
      }
      if (rep.error || rep.leftoverError) rep.ok = false;
      else if (preview) rep.ok = rep.stage === "fertig" && rep.rangesNow === 0;
      else if (!rep.hyphensPlanned) rep.ok = null;
      else {
        rep.ok = !!f && f.hyphens > 0 && f.hyphensVerified === f.hyphens &&
          (rep.profile !== "balanced" || f.longestRun <= Planner.typography.LIMIT) &&
          f.midLine === 0 && f.loneFragment === 0 && f.unmatched === 0 &&
          rep.verify.unmatched === 0 && !rep.rollbackIncomplete && rep.softHyphensAdded === 0 &&
          !rep.applyFailed && !rep.applySkipped && rep.rangesNow === f.hyphens && rep.probeRangesNow === 0;
        if (rep.ok && options.requireGuard) {
          try {
            rep.stage = "markierungen";
            const result = await call("confirmRun", state.guard, f.hyphens);
            if (result.verified !== f.hyphens || result.status?.blocked ||
                result.status?.guard?.proof !== state.guard.proof || result.status.stage !== "verified") throw new Error("HW_MARKS");
            state.status = result.status;
            rep.stage = "fertig";
          } catch (e) {
            rep.ok = false;
            rep.error = errText(e);
          }
        }
      }
      rep.calls = calls.slice(start);
      rep.exports = rep.calls.filter((c) => c.name === "exportPdf").length + (options.requireGuard && preview && rep.pages ? 1 : 0);
      rep.writes = rep.calls.filter((c) => c.name === "applyHyphens" || c.name === "removeHyphens").length;
      rep.totalMs = Math.round(clock() - t0);
    }

    async function runRemove(displayedRunId) {
      const t0 = clock();
      state.pdf = null;
      previewPlan = null;
      const start = calls.length;
      const rep = { run: "entfernen", ok: false };
      try {
        // Der sichtbare Beleg genügt als Eingabe. Der Server prüft unmittelbar
        // vor dem Löschen erneut Revision, Lauf und alle einzelnen Bereiche.
        const { left, dirty } = await hasLeftovers(state.status?.stage ? state.status : null);
        state.status = null;
        if (!dirty) return Object.assign(rep, { ok: null, removed: 0 });
        const guard = left.guard || state.guard;
        if (options.requireGuard && (!guard || !guard.runId || !guard.proof ||
          (displayedRunId !== undefined && displayedRunId !== guard.runId) ||
          (state.tabId && state.tabId !== guard.tabId) ||
          (state.guard && state.guard.runId && guard.runId !== state.guard.runId))) throw new Error("HW_CONFLICT");
        rep.expected = left.ranges;
        const r = await call("removeHyphens", null, guard);
        rep.removed = r.removed;
        rep.notHyphen = r.notHyphen;
        const snap = await call("getSnapshot");
        const post = await hasLeftovers(snap.status);
        rep.leftover = { ranges: post.left.ranges, probeRanges: post.left.probeRanges };
        if (state.before) {
          const now = snap.paragraphs.map(p => p.alignText);
          rep.identical = now.length === state.before.length && now.every((t, i) => t === state.before[i]);
        } else {
          rep.identical = r.restored === true ? true : null;
        }
        rep.ok = rep.identical === true && !post.dirty && rep.notHyphen === 0 &&
          rep.expected === rep.removed && (!options.requireGuard ||
            (r.restored && r.guard && r.guard.proof === snap.proof && r.guard.tabId === snap.tabId));
        if (rep.ok) { state.guard = null; state.status = post.left; }
      } catch (e) {
        rep.error = errText(e);
      } finally {
        rep.calls = calls.slice(start);
        rep.totalMs = Math.round(clock() - t0);
      }
      return rep;
    }

    return { configure, suggestions, runGate, runSet, runRemove, calls, state, errText };
  }

  const api = { createFlow, browserInflate, base64ToBytes, countShy, withHyphens, englishError };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwiseFlow = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
