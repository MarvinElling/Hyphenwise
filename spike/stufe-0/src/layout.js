// Hyphenwise Stufe 0 – Nachbau des Zeilenumbruchs von Google Docs aus gemessenen Zeichenbreiten.
// Annahme, die an echten Exporten geprüft wird: Docs bricht gierig um (jede Zeile so voll wie möglich),
// Leerzeichen am Zeilenende zählen nicht, ein weicher Trennstrich ist eine Umbruchstelle ohne Breite.
(function (root) {
  "use strict";

  const SHY = "\u00AD";

  /**
   * Natürliche Breite jedes Zeichens eines zugeordneten Absatzes, aus dem PDF gemessen.
   * Innerhalb eines Wortes zählt der gemessene Abstand zum nächsten Zeichen (enthält Unterschneidung),
   * sonst die Breite aus der Schrift mal dem Maßstab, den Docs beim Setzen nimmt.
   * @returns {{widths: Float64Array, fonts: string[], ok: boolean}}
   */
  function measure(text, match, scales) {
    const scaleOf = (g) => (typeof scales === "number" ? scales : (scales && scales[g.font + "@" + g.size.toFixed(2)]) || 1);
    const widths = new Float64Array(text.length);
    const fonts = new Array(text.length);
    let ok = true;
    for (const part of match.lines) {
      const items = part.line.items.slice(part.skip);
      // Jedes Item entspricht einem Zeichen des Absatztexts (ActualText-Spannen liefern genau ein Zeichen).
      let pos = part.start;
      const visible = items.filter((g) => g.ch !== "");
      const drawn = visible.map((g) => g.ch).join("");
      if (drawn.slice(0, part.end - part.start) !== text.slice(part.start, part.end)) { ok = false; continue; }
      visible.length = Math.min(visible.length, part.end - part.start);
      for (let k = 0; k < visible.length; k++) {
        const g = visible[k];
        const next = visible[k + 1];
        let w;
        if (g.ch === SHY) w = 0;
        else if (g.ch === " ") w = (g.w0 / 1000) * g.size * scaleOf(g);
        else if (next && next.ch !== " " && next.ch !== SHY && next.font === g.font && Math.abs(next.y - g.y) < 0.01 && next.x > g.x) w = next.x - g.x;
        else if (next && next.ch === SHY) {
          const after = visible[k + 2];
          w = after && after.ch !== " " && Math.abs(after.y - g.y) < 0.01 && after.x > g.x ? after.x - g.x : (g.w0 / 1000) * g.size * scaleOf(g);
        } else w = (g.w0 / 1000) * g.size * scaleOf(g);
        widths[pos] = w;
        fonts[pos] = g.font + "@" + g.size.toFixed(2);
        pos += g.ch.length;
      }
    }
    return { widths, fonts, ok };
  }

  /**
   * Gieriger Umbruch.
   * @param {string} text
   * @param {ArrayLike<number>} widths  Breite je Zeichen (weicher Trennstrich 0)
   * @param {(lineIndex: number) => number} avail  verfügbare Breite je Zeile
   * @param {{hyphenWidth?: (offset: number) => number, softHyphenDrawsHyphen?: boolean, eps?: number}} [opts]
   *   softHyphenDrawsHyphen: so umbrechen, als zeichnete Docs am weichen Trennstrich einen Strich
   *   (gewünschtes Verhalten); sonst wie Docs heute (Umbruch ohne Strich).
   * @returns {{breaks: number[], forced: boolean}}  breaks = Beginn jeder Folgezeile
   */
  function greedy(text, widths, avail, opts) {
    const o = Object.assign({ eps: 0, softHyphenDrawsHyphen: false, hyphenWidth: () => 0 }, opts);
    const breaks = [];
    let forced = false;
    let start = 0;
    let line = 0;
    while (start < text.length) {
      const W = avail(line) + o.eps;
      let width = 0;
      let best = -1; // Beginn der Folgezeile beim letzten passenden Umbruch
      let i = start;
      for (; i < text.length; i++) {
        const ch = text[i];
        if (ch === " ") {
          // Umbruch nach den Leerzeichen; Leerzeichen am Zeilenende zählen nicht
          let j = i;
          while (j < text.length && text[j] === " ") j++;
          if (width <= W) best = j;
          else break;
          for (let k = i; k < j; k++) width += widths[k];
          i = j - 1;
          continue;
        }
        if (ch === SHY) {
          const extra = o.softHyphenDrawsHyphen ? o.hyphenWidth(i) : 0;
          if (width + extra <= W) best = i + 1;
          continue;
        }
        width += widths[i];
        if (ch === "-" || ch === "‐") {
          if (width <= W && i + 1 < text.length) best = i + 1;
        }
        if (width > W) break;
      }
      if (i >= text.length && width <= W) break; // Rest passt in die Zeile
      if (best <= start) { // nichts passt: Docs bricht mitten im Wort um
        forced = true;
        let w = 0, k = start;
        while (k < text.length && w + widths[k] <= W) { w += widths[k]; k++; }
        best = Math.max(k, start + 1);
      }
      breaks.push(best);
      start = best;
      line++;
    }
    return { breaks, forced };
  }

  /**
   * Maßstab je Schrift und Größe: Verhältnis der gemessenen Abstände innerhalb von Wörtern zur Breite aus
   * der Schrift (Docs setzt minimal enger als die Schriftbreiten, z. B. 0,99929).
   * @returns {Object<string, number>}
   */
  function calibrate(lines) {
    const ratios = {};
    for (const line of lines) {
      const it = line.items;
      for (let k = 0; k + 1 < it.length; k++) {
        const a = it[k], b = it[k + 1];
        if (a.actual || b.actual || a.ch === " " || b.ch === " " || !a.ch || a.font !== b.font || a.w0 <= 0) continue;
        if (Math.abs(a.y - b.y) > 0.01) continue;
        const key = a.font + "@" + a.size.toFixed(2);
        (ratios[key] = ratios[key] || []).push((b.x - a.x) / ((a.w0 / 1000) * a.size));
      }
    }
    const out = {};
    for (const [key, list] of Object.entries(ratios)) {
      list.sort((x, y) => x - y);
      out[key] = list[list.length >> 1];
    }
    return out;
  }

  // Breite des Bindestrichs (Einheiten je 1000) für gängige Docs-Schriften, falls die Schrift im PDF
  // keinen Bindestrich enthält. Unbekannte Schriften bekommen keine Trennungen.
  const HYPHEN_UNITS = { ArialMT: 333.00781, "Arial-BoldMT": 333.00781, "Arial-ItalicMT": 333.00781, TimesNewRomanPSMT: 333.00781, "TimesNewRomanPS-BoldMT": 333.00781, "TimesNewRomanPS-ItalicMT": 333.00781 };

  /** Breite des Bindestrichs für eine Schrift aus dem PDF (Name mit Untergruppen-Präfix, z. B. AAAAAA+ArialMT). */
  function hyphenWidth(pdfFonts, fontKey, scales) {
    const at = fontKey.lastIndexOf("@");
    const name = fontKey.slice(0, at), size = Number(fontKey.slice(at + 1));
    const font = pdfFonts[name];
    let units = null;
    if (font && font.toUnicode) for (const [code, uni] of font.toUnicode) if (uni === "-" && font.widths.has(code)) units = font.widths.get(code);
    if (units === null) units = HYPHEN_UNITS[name.replace(/^[A-Z]{6}\+/, "")] || null;
    if (units === null) return null;
    return (units / 1000) * size * ((scales && scales[fontKey]) || 1);
  }

  const api = { measure, greedy, calibrate, hyphenWidth, SHY };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwiseLayout = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
