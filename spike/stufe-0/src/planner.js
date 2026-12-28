// Hyphenwise Stufe 0 – plant die Trennstriche eines Absatzes und prüft sie nach.
// Ablauf je Absatz: (1) Nachbau des heutigen Umbruchs muss den Export genau treffen, sonst bleibt der
// Absatz ungetrennt. (2) Umbruch so berechnen, als zeichnete Docs am weichen Trennstrich einen Strich.
// (3) Den Endzustand mit echten Strichen nachrechnen; nur wenn jeder Strich am Zeilenende landet, wird
// er geplant. (4) Nach dem Schreiben prüft verify() am neuen Export und nennt, was zurückzunehmen ist.
(function (root) {
  "use strict";

  const L = typeof module === "object" && module.exports ? require("./layout.js") : root.HyphenwiseLayout;
  const C = typeof module === "object" && module.exports ? require("./core.js") : root.HyphenwiseCore;
  const A = typeof module === "object" && module.exports ? require("./align.js") : root.HyphenwiseAlign;
  const T = typeof module === "object" && module.exports ? require("./typography.js") : root.HyphenwiseTypography;
  const SHY = "\u00AD";
  // So viel Luft (pt) muss ein Strich in seiner Zeile mindestens lassen. An den Testdokumenten war eine Zeile
  // nie mehr als 0,005 pt breiter als berechnet; die knappste, die Docs dort noch füllte, hatte 0,06 pt Luft.
  const SAFETY = 0.05;

  function same(a, b) {
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }

  /**
   * Steht im Abschnitt text[from..to) nur ein Wort oder Wortteil? Endet so eine Zeile mit einem gesetzten
   * Strich, steht der Wortteil allein in der Zeile; das soll nicht vorkommen (Abbruchkriterium 2).
   */
  function loneWord(text, from, to) {
    return !/\s/.test(text.slice(from, to).trim());
  }

  /** Linker Rand je Zeile aus dem Export (Zeile 0 kann eingerückt sein oder ein Aufzählungszeichen tragen). */
  function leftEdges(match) {
    return match.lines.map((part) => part.line.items[part.skip].x);
  }

  /**
   * @param {{text: string, match: any, rightEdge: number}} para
   * @param {{hyphenator: any, scales: Object<string, number>, pdfFonts: any, safety?: number}} ctx
   */
  function planParagraph(para, ctx) {
    const safety = ctx.safety === undefined ? SAFETY : ctx.safety;
    const text = para.text;
    const observed = A.lineBreaks(para.match);
    const meas = L.measure(text, para.match, ctx.scales, ctx.pdfFonts);
    if (!meas.ok) return { status: "messung-fehlgeschlagen" };
    const edges = leftEdges(para.match);
    // Folgezeilen beginnen am Rand der zweiten Zeile; ein einzeiliger Absatz hat nur den ersten Rand.
    const left = (line) => (line === 0 ? edges[0] : edges.length > 1 ? edges[1] : edges[0]);
    // Rechter Rand: bekannt (Fließtext) oder aus den Zeilen eingegrenzt (z. B. Tabellenzellen).
    const bounds = inferEdge(text, meas.widths, observed, left);
    let lo, hi;
    if (typeof para.rightEdge === "number") {
      lo = hi = para.rightEdge;
      if (lo < bounds.lo - 0.01 || lo >= bounds.hi) return { status: "rand-widerspricht-zeilen", observed, bounds };
    } else {
      // knapp innerhalb der Grenzen, damit Rundungsfehler nicht über die Seite entscheiden
      lo = bounds.lo + 0.0005;
      hi = bounds.hi - 0.0005;
      if (!(hi >= lo) || !isFinite(hi)) return { status: "rand-unbekannt", observed, bounds };
    }
    const availFor = (line) => lo - left(line);
    const availHi = (line) => hi - left(line);

    // (1) Torprüfung: der Nachbau muss den heutigen Umbruch an beiden Randannahmen treffen
    const now = L.greedy(text, meas.widths, availFor);
    const nowHi = L.greedy(text, meas.widths, availHi);
    if (!same(now.breaks, observed) || !same(nowHi.breaks, observed)) return { status: "nachbau-weicht-ab", observed, predicted: now.breaks, bounds };

    // (2) Kandidaten und Wunschumbruch
    const hw = (pos) => L.splitWidth(meas, pos, ctx.pdfFonts, ctx.scales);
    const words = C.findBreaks(text, ctx.hyphenator);
    const all = words.flatMap((w) => w.breaks);
    const cands = all.filter((p) => hw(p) !== null);
    // Trennstellen ohne bekannte Breite (siehe splitWidth): bleiben ungetrennt, werden aber gezählt
    const noWidth = all.filter((p) => hw(p) === null).map((p) => meas.fonts[p - 1] || "?");
    /** Umbruch mit Strichen an den Stellen use, wenn jeder Strich reserve pt Luft lassen muss. */
    const wishFor = (use, reserve) => {
      const virt = buildVirtual(text, meas.widths, use, SHY, 0);
      const { breaks } = L.greedy(virt.text, virt.widths, availFor, {
        softHyphenDrawsHyphen: true,
        hyphenWidth: (i, lineStart) => {
          if (!virt.isMark[i]) return 0; // weicher Trennstrich des Nutzers: Docs zeichnet dort keinen Strich
          return loneWord(virt.text, lineStart, i) ? Infinity : hw(virt.toOrig[i]) + reserve;
        },
      });
      return { virt, breaks, chosen: breaks.filter((b) => virt.isMark[b - 1]).map((b) => virt.toOrig[b - 1]) };
    };
    const balanced = ctx.profile === "balanced";
    const typography = {
      text, words, widths: meas.widths, widthFor: availFor, markWidth: hw, safety,
      lines: para.match.lines, alignment: para.alignment, locale: ctx.locale,
    };
    const preferred = balanced ? T.choose(typography) : cands;
    function simulate(options, strict) {
      const excluded = new Set();
      for (let round = 0; round < 12; round++) {
        const { virt, breaks, chosen } = wishFor(options.filter((p) => !excluded.has(p)), safety);
        // Nach einer Abweichung kann die verkürzte Auswahl eine neue Serie
        // erzeugen. Im ausgewogenen Modus den Absatz unverändert lassen.
        if (strict && !same(options, chosen)) break;
        // (3) Endzustand nachrechnen: echte Striche an den gewählten Stellen, keine weichen
        const fin = buildVirtual(text, meas.widths, chosen, "-", (p) => hw(p));
        const sim = L.greedy(fin.text, fin.widths, availFor);
        const simHi = L.greedy(fin.text, fin.widths, availHi);
        const expected = breaks.map((b) => (virt.isMark[b - 1] ? fin.markAt(virt.toOrig[b - 1]) + 1 : fin.fromOrig(virt.toOrig[b])));
        if (!sim.forced && !simHi.forced && same(sim.breaks, expected) && same(simHi.breaks, expected)) {
          return { chosen, finalText: fin.text, predicted: sim.breaks };
        }
        // Erste Abweichung: den Kandidaten dieser Zeile ausschließen und neu rechnen
        let k = 0;
        while (k < expected.length && sim.breaks[k] === expected[k] && simHi.breaks[k] === expected[k]) k++;
        const lineStart = k > 0 ? expected[k - 1] : 0;
        const bad = chosen.find((p) => fin.markAt(p) + 1 >= lineStart);
        if (bad === undefined) break;
        excluded.add(bad);
      }
      return null;
    }
    const result = simulate(preferred, balanced);
    // Idealzahl: wie viele Zeilen ohne Sicherheitsabstand an einem Strich enden würden
    const reference = wishFor(cands, 0).chosen;
    const ideal = reference.length;
    const compact = balanced ? simulate(cands, false) : result;
    const retained = new Set(result?.chosen);
    const comparison = { compactCount: compact?.chosen.length || 0,
      omitted: compact?.chosen.filter(p => !retained.has(p)).length || 0 };
    // Zeilen, die heute an einem weichen Trennstrich des Nutzers enden (Wort ohne sichtbaren Strich umbrochen)
    const userShyLineEnds = observed.filter((b) => text[b - 1] === SHY).length;
    if (!result || result.chosen.length === 0) return { status: "keine-trennung", observed, ideal, ...comparison, noWidth, userShyLineEnds };

    // Nur lokal in der Seitenleiste. Zulässig ist eine Teilmenge der noch
    // verifizierten Striche. Beide Randannahmen müssen weiterhin passen.
    function repair(keep, pageEnds, lines) {
      const retain = new Set(keep);
      for (const p of pageEnds) retain.delete(p);
      const subset = T.choose({ ...typography, retain, lines, maxLines: typography.lines.length });
      return simulate(subset, true)?.chosen || keep.filter(p => p < pageEnds[0]);
    }

    return {
      status: "geplant",
      repair: balanced ? repair : undefined,
      hyphens: result.chosen,
      finalText: result.finalText,
      predicted: result.predicted,
      linesBefore: observed.length + 1,
      linesAfter: result.predicted.length + 1,
      ideal,
      ...comparison,
      noWidth,
      userShyLineEnds,
    };
  }

  /**
   * Grenzt den rechten Rand aus dem beobachteten Umbruch ein: Jede Zeile passt (Untergrenze lo), und die
   * nächste Umbruchstelle hätte nicht mehr gepasst (Obergrenze hi).
   */
  function inferEdge(text, widths, observed, left) {
    const starts = [0, ...observed];
    let lo = -Infinity, hi = Infinity;
    const isOpp = (i) => text[i] === " " || text[i] === SHY;
    for (let k = 0; k < starts.length; k++) {
      const s = starts[k];
      const e = k + 1 < starts.length ? starts[k + 1] : text.length;
      let end = e;
      while (end > s && (text[end - 1] === " " || text[end - 1] === SHY)) end--;
      let w = 0;
      for (let i = s; i < end; i++) w += widths[i];
      lo = Math.max(lo, left(k) + w);
      if (k + 1 >= starts.length) break;
      // Breite bis zur nächsten Umbruchstelle nach e
      let j = e, nw = w;
      for (let i = end; i < e; i++) if (text[i] !== SHY) nw += widths[i];
      for (; j < text.length; j++) {
        if (isOpp(j)) break;
        nw += widths[j];
        if (text[j] === "-" || text[j] === "\u2010") { j++; break; }
      }
      if (j < text.length || j === text.length) hi = Math.min(hi, left(k) + nw);
    }
    return { lo, hi };
  }

  /** Text mit eingefügten Zeichen an Positionen (Originaloffsets) und Abbildung der Offsets. */
  function buildVirtual(text, widths, positions, mark, markWidth) {
    const pos = [...positions].sort((a, b) => a - b);
    let out = "";
    const w = [];
    const isMark = []; // je Zeichen des neuen Texts: true für eingefügte Zeichen
    const toOrig = []; // je Zeichen des neuen Texts: Originaloffset (für Einfügungen: Position dahinter)
    let last = 0;
    for (const p of pos) {
      for (let i = last; i < p; i++) { out += text[i]; w.push(widths[i]); toOrig.push(i); isMark.push(false); }
      out += mark;
      w.push(typeof markWidth === "function" ? markWidth(p) : markWidth);
      toOrig.push(p);
      isMark.push(true);
      last = p;
    }
    for (let i = last; i < text.length; i++) { out += text[i]; w.push(widths[i]); toOrig.push(i); isMark.push(false); }
    toOrig.push(text.length);
    // Index des Originalzeichens p im neuen Text; Einfügungen an p stehen vor diesem Zeichen.
    const fromOrig = (p) => p + pos.filter((q) => q <= p).length;
    // Index der Einfügung an Position p im neuen Text.
    const markAt = (p) => p + pos.filter((q) => q < p).length;
    return { text: out, widths: w, toOrig, isMark, fromOrig, markAt };
  }

  /**
   * Prüft nach dem Schreiben: Jeder gesetzte Strich steht am Zeilenende, und der Umbruch ist der berechnete.
   * @param {{finalText: string, hyphens: number[], predicted: number[]}} plan
   * @param {any} match  Zuordnung des Absatzes im neuen Export
   * @returns {{ok: boolean, keep: number[], drop: number[], midLine: number[]}}
   */
  function verify(plan, match) {
    if (!match) return { ok: false, keep: [], drop: plan.hyphens.slice(), midLine: [], reason: "nicht-zugeordnet" };
    const observed = A.lineBreaks(match);
    const breakSet = new Set(observed);
    const finPos = plan.hyphens.map((p, i) => p + i); // Position des Strichs im Endtext (Striche aufsteigend)
    const midLine = plan.hyphens.filter((p, i) => !breakSet.has(finPos[i] + 1));
    if (same(observed, plan.predicted) && midLine.length === 0) return { ok: true, keep: plan.hyphens.slice(), drop: [], midLine };
    // Erste abweichende Zeile: alles davor bleibt, alles ab dort wird zurückgenommen
    let k = 0;
    while (k < observed.length && observed[k] === plan.predicted[k]) k++;
    const firstBadLineStart = k === 0 ? 0 : observed[k - 1];
    const keep = [], drop = [];
    plan.hyphens.forEach((p, i) => {
      if (finPos[i] + 1 <= firstBadLineStart && breakSet.has(finPos[i] + 1)) keep.push(p);
      else drop.push(p);
    });
    return { ok: false, keep, drop, midLine, observed };
  }

  const api = { planParagraph, verify, buildVirtual, inferEdge, loneWord, typography: T };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwisePlanner = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
