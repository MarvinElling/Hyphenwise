// Hyphenwise Stufe 0 – Ablauf der Seitenleiste: Grundprüfung, Setzen, Entfernen, Messungen.
// Läuft in der Seitenleiste (Browser) und in Node (Test mit nachgebautem Server).
// server: asynchrone Funktionen mit den Namen aus Code.gs. libs: Module aus src/ und ein inflate.
// Berichte enthalten nur Zahlen, Statusangaben, Schriftnamen und Absatznummern, keinen Dokumenttext.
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
  async function browserInflate(data) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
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

  const errText = (e) => String((e && e.message) || e);
  const LEFTOVER_MSG = "Im Dokument stehen noch Striche oder Probenreste aus einem früheren Lauf. Erst „3. Entfernen“ drücken.";

  function createFlow(server, libs, opts) {
    const options = opts || {};
    const clock = options.clock || (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
    const log = options.log || (() => {});
    const { Align, Planner } = libs;
    const calls = [];
    const state = { before: null, tabId: null, setHyphens: null };

    async function call(name, ...args) {
      const t0 = clock();
      const res = await server[name](...args);
      calls.push({ name, ms: Math.round(clock() - t0), serverMs: res && typeof res.ms === "number" ? res.ms : undefined });
      return res;
    }

    async function exportAndRead() {
      const exp = await call("exportPdf");
      const t0 = clock();
      const pdf = await libs.Pdf.readDocsPdf(base64ToBytes(exp.base64), libs.inflate);
      return { pdf, bytes: exp.bytes, readMs: Math.round(clock() - t0) };
    }

    /** Striche, die nicht am Zeilenende stehen (Originaloffsets). */
    function midLine(hyphens, match) {
      const br = new Set(Align.lineBreaks(match));
      return hyphens.filter((p, i) => !br.has(p + i + 1));
    }

    /** Zeilen, die an einem eigenen Strich enden und nur aus einem Wortteil bestehen. */
    function loneFragments(text, hyphens, match) {
      const fin = withHyphens(text, hyphens);
      const breaks = [0, ...Align.lineBreaks(match), fin.length];
      const ends = new Set(hyphens.map((p, i) => p + i + 1));
      let n = 0;
      for (let k = 0; k + 1 < breaks.length; k++) {
        if (ends.has(breaks[k + 1]) && !/\s/.test(fin.slice(breaks[k], breaks[k + 1]).trim())) n++;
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

    async function hasLeftovers() {
      const left = await call("countLeftovers");
      return { left, dirty: left.ranges > 0 || left.probeRanges > 0 };
    }

    /** Kriterium 1: weiche Trennstriche über DocumentApp schreiben, im PDF aus getAs wiederfinden, aufräumen. */
    async function runGate() {
      const start = calls.length;
      const rep = { run: "grundpruefung", ok: false };
      let probe = null;
      try {
        const pre = await hasLeftovers();
        if (pre.dirty) return Object.assign(rep, { error: LEFTOVER_MSG, refused: true });
        log("Export vor der Probe …");
        rep.shyBefore = countShy((await exportAndRead()).pdf);
        log("Drei weiche Trennstriche schreiben …");
        probe = await call("probeInsertSoftHyphens");
        if (probe.key === null) return Object.assign(rep, { reason: "kein-langes-wort" });
        rep.paragraph = probe.key;
        rep.inserted = probe.inserted;
        log("Export nach der Probe …");
        rep.shyAfter = countShy((await exportAndRead()).pdf);
        log("Aufräumen …");
        const removed = await call("removeHyphens", probe.ids);
        probe = null;
        rep.removed = removed.removed;
        rep.notHyphen = removed.notHyphen;
        rep.shyClean = countShy((await exportAndRead()).pdf);
        rep.leftover = await call("countLeftovers");
        rep.ok = rep.inserted === 3 && rep.shyAfter - rep.shyBefore === 3 && rep.removed === 3 &&
          rep.notHyphen === 0 && rep.shyClean === rep.shyBefore && rep.leftover.probeRanges === 0;
      } catch (e) {
        rep.error = errText(e);
        if (probe && probe.ids) {
          try { rep.cleanup = await call("removeHyphens", probe.ids); } catch (e2) { rep.cleanupError = errText(e2); }
        }
      } finally {
        rep.calls = calls.slice(start);
      }
      return rep;
    }

    /** Planung je Absatz am ersten Export; füllt die Zählungen im Bericht. */
    function planAll(rep, snap, pdf) {
      const ctx = {
        hyphenator: libs.Core.createHyphenator(libs.Patterns.patterns, { leftMin: libs.Patterns.leftMin, rightMin: libs.Patterns.rightMin }),
        scales: libs.Layout.calibrate(pdf.lines),
        pdfFonts: pdf.fonts,
      };
      rep.scales = ctx.scales;
      const align = alignAll(snap, pdf, (p) => p.alignText);
      const planned = [];
      for (const p of snap.paragraphs) {
        if (!p.text.trim()) continue;
        const match = align.get("k" + p.key);
        let r = null;
        let status;
        if (p.skip) status = "ausgelassen:" + p.skip;
        else if (!match) status = "nicht-zugeordnet";
        else status = (r = Planner.planParagraph({ text: p.text, match, rightEdge: p.rightEdge }, ctx)).status;
        bump(rep.statuses, status, 1);
        bump(rep.linesByStatus, status, match ? match.lines.length : 0);
        if (p.inTable) bump(rep.tableStatuses, status, 1);
        if (r && typeof r.ideal === "number") rep.ideal += r.ideal;
        if (r && r.userShyLineEnds) rep.userShyLineEnds += r.userShyLineEnds;
        if (r && r.noWidth) for (const f of r.noWidth) { rep.noWidth.count++; bump(rep.noWidth.fonts, f, 1); }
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

    /** Prüft die behaltenen Striche aller geschriebenen Absätze an einem Export. */
    function checkFinal(snap, pdf, live) {
      const byKey = new Map(live.map((x) => [x.key, x]));
      const align = alignAll(snap, pdf, (p) => (byKey.has(p.key) ? withHyphens(p.text, byKey.get(p.key).kept) : p.alignText));
      const fin = { hyphens: 0, hyphensVerified: 0, midLine: 0, loneFragment: 0, unmatched: 0, pages: {} };
      for (const x of live) {
        const match = align.get("k" + x.key);
        fin.hyphens += x.kept.length;
        // Nicht wiedergefunden: zählt nicht als bestätigt, auch wenn Export 2 ihn noch bestätigt hatte
        if (!match) { fin.unmatched++; x.verified = 0; continue; }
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
    async function runSet() {
      const start = calls.length;
      const t0 = clock();
      const rep = {
        run: "setzen", stage: "start", statuses: {}, linesByStatus: {}, tableStatuses: {},
        ideal: 0, userShyLineEnds: 0, noWidth: { count: 0, fonts: {} }, failed: [], hyphensPlanned: 0, warnings: [],
      };
      let left0 = null;
      let planned = [];
      try {
        const pre = await hasLeftovers();
        left0 = pre.left;
        if (pre.dirty) return Object.assign(rep, { error: LEFTOVER_MSG, refused: true });
        rep.stage = "lesen";
        log("Absätze lesen …");
        const snap = await call("getSnapshot");
        Object.assign(rep, { tabs: snap.tabs, tables: snap.tables, pageWidth: snap.pageWidth, marginRight: snap.marginRight });
        if (snap.tabs > 1) rep.warnings.push("mehrere-tabs");
        state.before = snap.paragraphs.map((p) => p.alignText);
        state.tabId = snap.tabId;
        rep.stage = "export1";
        log("Export 1 lesen …");
        const first = await exportAndRead();
        Object.assign(rep, { pages: first.pdf.pages.length, unsupportedPages: first.pdf.pages.filter((p) => p.unsupported).length, pdfBytes: first.bytes, readMs: first.readMs, linesTotal: first.pdf.lines.length });
        rep.stage = "planen";
        log("Planen …");
        const tPlan = clock();
        planned = planAll(rep, snap, first.pdf);
        rep.planMs = Math.round(clock() - tPlan);
        rep.paragraphsPlanned = planned.length;
        rep.hyphensPlanned = planned.reduce((s, x) => s + x.plan.hyphens.length, 0);
        if (!planned.length) { rep.stage = "fertig"; return rep; }

        rep.stage = "schreiben";
        log("Schreiben: " + rep.hyphensPlanned + " Striche …");
        const applied = await call("applyHyphens", planned.map((x) => ({ key: x.key, expect: x.text, offsets: x.plan.hyphens })));
        Object.assign(rep, { applied: applied.applied, applySkipped: applied.skipped.length, applyFailed: (applied.failed || []).length });
        const notLive = new Set(applied.skipped.concat((applied.failed || []).map((f) => f.key)));
        const live = planned.filter((x) => !notLive.has(x.key));
        const liveByKey = new Map(live.map((x) => [x.key, x]));
        // Teilweise geschriebene Absätze: ihre Striche haben Bereiche und werden zurückgenommen
        const dropIds = [];
        for (const f of applied.failed || []) dropIds.push(...(applied.ids[f.key] || []));

        rep.stage = "export2";
        log("Export 2 prüfen …");
        const second = await exportAndRead();
        const align2 = alignAll(snap, second.pdf, (p) => (liveByKey.has(p.key) ? liveByKey.get(p.key).plan.finalText : p.alignText));
        const v2 = { paragraphs: live.length, ok: 0, keep: 0, drop: 0, midLine: 0, loneFragment: 0, unmatched: 0 };
        const pages = {};
        for (const x of live) {
          const match = align2.get("k" + x.key);
          const v = Planner.verify(x.plan, match);
          if (v.ok) v2.ok++;
          if (!match) v2.unmatched++;
          else v2.loneFragment += loneFragments(x.text, x.plan.hyphens, match);
          v2.keep += v.keep.length;
          v2.drop += v.drop.length;
          v2.midLine += v.midLine.length;
          const ids = applied.ids[x.key];
          for (const h of v.drop) dropIds.push(ids[x.plan.hyphens.indexOf(h)]);
          x.kept = v.keep;
          x.verified = v.keep.length;
          if (match) countPages(pages, x.kept, match);
        }
        rep.verify = v2;
        rep.final = { hyphens: v2.keep, hyphensVerified: v2.keep, midLine: v2.midLine, loneFragment: v2.loneFragment, unmatched: v2.unmatched, pages };
        if (dropIds.length) {
          rep.stage = "ruecknahme";
          log("Zurücknehmen: " + dropIds.length + " Striche …");
          const rb = await call("removeHyphens", dropIds);
          rep.rollback = { asked: dropIds.length, removed: rb.removed, notHyphen: rb.notHyphen };
          rep.rollbackIncomplete = rb.removed !== dropIds.length || rb.notHyphen > 0;
          rep.stage = "export3";
          log("Export 3 prüfen …");
          rep.final = checkFinal(snap, (await exportAndRead()).pdf, live);
        }
        rep.stage = "fertig";
      } catch (e) {
        rep.error = errText(e);
      } finally {
        await finishSet(rep, start, t0, left0, planned);
      }
      return rep;
    }

    async function finishSet(rep, start, t0, left0, planned) {
      try {
        const left1 = await call("countLeftovers");
        rep.rangesNow = left1.ranges;
        rep.probeRangesNow = left1.probeRanges;
        if (left0) rep.softHyphensAdded = left1.softHyphens - left0.softHyphens;
      } catch (e) {
        rep.leftoverError = errText(e);
      }
      const f = rep.final;
      state.setHyphens = f ? f.hyphens : 0;
      // Die Idealzahl ist der Umbruch ohne Sicherheitsabstand, kein Höchstwert: Mit Abstand können in einem
      // Absatz auch mehr Zeilen an einem Strich enden. Jeder Absatz zählt darum höchstens mit seiner
      // Idealzahl, die Abdeckung misst nur Verluste und bleibt bei höchstens 100 %.
      const verified = f ? planned.reduce((s, x) => s + Math.min(x.verified || 0, x.plan.ideal), 0) : 0;
      rep.idealCounted = verified;
      // Abdeckung (a): nur nachgerechnete Absätze; (b): hochgerechnet auf alle zugeordneten Fließtextzeilen
      rep.coverage = rep.ideal ? Math.round((1000 * verified) / rep.ideal) / 10 : null;
      const scale = rep.linesPassedGate ? (rep.linesPassedGate + rep.linesNotPlanned) / rep.linesPassedGate : null;
      rep.coverageEstimate = rep.ideal && scale ? Math.round((1000 * verified) / (rep.ideal * scale)) / 10 : null;
      rep.calls = calls.slice(start);
      rep.exports = rep.calls.filter((c) => c.name === "exportPdf").length;
      rep.writes = rep.calls.filter((c) => c.name === "applyHyphens" || c.name === "removeHyphens").length;
      rep.totalMs = Math.round(clock() - t0);
      if (rep.error) rep.ok = false;
      else if (!rep.hyphensPlanned) rep.ok = null; // nichts zu setzen: weder Erfolg noch Fehler
      else rep.ok = !!f && f.hyphens > 0 && f.midLine === 0 && f.loneFragment === 0 && f.unmatched === 0 &&
        rep.verify.unmatched === 0 && !rep.rollbackIncomplete && rep.softHyphensAdded === 0 && !rep.applyFailed;
    }

    /** Kriterium 5: alle eigenen Striche und Probenreste entfernen und den Text vergleichen. */
    async function runRemove() {
      const start = calls.length;
      const rep = { run: "entfernen", ok: false };
      try {
        const r = await call("removeHyphens", null);
        rep.removed = r.removed;
        rep.notHyphen = r.notHyphen;
        const snap = await call("getSnapshot");
        if (state.tabId && snap.tabId && state.tabId !== snap.tabId) rep.tabChanged = true;
        rep.leftover = await call("countLeftovers");
        if (state.before) {
          const now = snap.paragraphs.map((p) => p.alignText);
          rep.identical = now.length === state.before.length && now.every((t, i) => t === state.before[i]);
          if (!rep.identical) rep.firstDiffParagraph = now.findIndex((t, i) => t !== state.before[i]);
        } else {
          rep.identical = null; // Seitenleiste wurde seit "Setzen" geschlossen: kein Vergleich möglich
        }
        rep.expected = state.setHyphens;
        rep.ok = rep.identical !== false && rep.notHyphen === 0 && rep.leftover.ranges === 0 && rep.leftover.probeRanges === 0;
        // Ohne vorher gesetzte Striche oder ohne Vergleich prüft "Entfernen" nichts: weder Erfolg noch Fehler
        if (rep.ok && (rep.identical === null || !state.setHyphens)) rep.ok = null;
      } catch (e) {
        rep.error = errText(e);
      } finally {
        rep.calls = calls.slice(start);
      }
      return rep;
    }

    async function runBench(n) {
      try {
        const r = await call("benchmarkNamedRanges", n);
        return Object.assign({ run: "bereiche", ok: !r.error }, r, { callMs: calls[calls.length - 1].ms });
      } catch (e) {
        return { run: "bereiche", n, ok: false, error: errText(e) };
      }
    }

    async function runSleep(sec) {
      const t0 = clock();
      try {
        const r = await call("sleepProbe", sec);
        return { run: "zeitgrenze", sec, ok: true, serverMs: r.ms, callMs: Math.round(clock() - t0) };
      } catch (e) {
        return { run: "zeitgrenze", sec, ok: false, error: errText(e), callMs: Math.round(clock() - t0) };
      }
    }

    return { runGate, runSet, runRemove, runBench, runSleep, calls, state };
  }

  const api = { createFlow, browserInflate, base64ToBytes, countShy, withHyphens };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwiseFlow = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
