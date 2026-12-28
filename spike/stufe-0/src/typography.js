// Absatzoptimierung für den tatsächlich durch Bindestriche steuerbaren Docs-Umbruch.
// Ein Pfad darf nur natürliche Zeilenenden oder geprüfte sprachliche Stellen verwenden.
(function (root) {
  "use strict";
  const LIMIT = 2;
  // Arbeit pro Absatz begrenzen. Besonders bei vielen Seitenwechseln können
  // an einer Textposition zahlreiche mögliche Zeilennummern zusammenkommen.
  const MAX_TRANSITIONS = 100000;
  const MAX_SCAN = 2000000;
  const HYPHEN = /[-\u2010]/;
  const SHY = "\u00ad";
  const DE_PART = /^(?:arbeit|bereich|bericht|dienst|einrichtung|entwurf|entwicklung|ergebnis|gesetz|grund|haus|kosten|land|leitung|mittel|ordnung|pflicht|planung|recht|schutz|stelle|system|technik|verfahren|verwaltung|versorgung|vertrag|wesen|wirtschaft|zeit)/;
  const EN_PART = /^(?:book|board|house|keeper|land|light|room|shop|ship|work|ware|less|ness|ment)$/;

  // Die Fuge ist nur ein Bonus unter bereits zulässigen Stellen.
  function penalty(word, at, locale) {
    if (word.length > 256) return Infinity;
    const prefix = word.slice(0, at).normalize("NFC");
    const suffix = word.slice(at).normalize("NFC");
    if (prefix.length < 3 || suffix.length < 3) return Infinity;
    const preferred = (locale === "de-DE" ? DE_PART : EN_PART).test(suffix.toLowerCase());
    return (preferred ? 0.09 : 0.16) + (prefix.length === 3 ? 0.07 : 0) + (suffix.length === 3 ? 0.12 : 0);
  }

  // Die letzte Zeile ist linksbündig. Einen kurzen, durch Trennung allein
  // zurückgebliebenen Wortrest vermeiden, selbst wenn davor Platz gespart würde.
  function cost(ragged, width, used, spaces, last, fragment) {
    if (last) return fragment ? Infinity : 0.6 * Math.max(0, 1 - used / (width * 0.24)) ** 2;
    const gap = Math.max(0, width - used);
    const stretch = gap / (ragged ? width * 0.09 : Math.max(spaces, width * 0.018));
    return 0.68 + Math.max(0, stretch - 0.12) ** 2;
  }

  function choose({ text, widths, words, widthFor, markWidth, safety, lines, alignment, locale,
    retain, maxLines = lines.length }) {
    const n = text.length;
    if (!words.length || !lines.length || n > 65536) return [];
    const sum = new Float64Array(n + 1), spaces = new Float64Array(n + 1);
    const wordStarts = new Uint32Array(n + 1);
    const marks = new Map(), states = new Map();
    let inWord = false;
    for (let i = 0; i < n; i++) {
      sum[i + 1] = sum[i] + widths[i];
      spaces[i + 1] = spaces[i] + (text[i] === " " ? widths[i] : 0);
      const current = /\S/u.test(text[i]);
      wordStarts[i + 1] = wordStarts[i] + Number(current && !inWord);
      inWord = current;
    }
    // Entspricht einem inneren Leerraum in text.slice(start, end).trim().
    // Der Rest eines schon getrennten Wortes zählt auf der Folgezeile mit.
    function multipleWords(start, end) {
      const continued = start > 0 && /\S/u.test(text[start - 1]) && /\S/u.test(text[start]);
      return wordStarts[end] - wordStarts[start] + Number(continued) > 1;
    }
    let candidates = n;
    for (const w of words) for (const p of w.breaks) {
      if (--candidates < 0) return [];
      if (retain && !retain.has(p)) continue;
      const extra = markWidth(p);
      if (extra === null) continue;
      // Die Fuge bekommt nur dann einen zusätzlichen Bonus, wenn beide
      // Bestandteile belegt sind. Das überstimmt keine Umbruchsperre.
      const weight = penalty(w.word, p - w.start, locale) * (w.boundary === p ? 0.4 : 1);
      if (Number.isFinite(weight)) marks.set(p, { extra, weight });
    }
    if (!marks.size) return [];
    // Bei Seitenwechseln kann dieselbe Textposition in unterschiedlichen
    // Zeilen liegen. Dann muss auch die Zeilennummer Teil des Zustands sein.
    const spansPages = lines[0].line.page !== lines[lines.length - 1].line.page;
    states.set(0, new Map([[0, { position: 0, run: 0, line: 0, score: 0, count: 0 }]]));
    function relax(prev, position, used, space, mark, existing, width) {
      const last = position === n;
      if (prev.line >= maxLines || (!last && prev.line + 1 >= maxLines)) return;
      const pageEnd = !last && prev.line + 1 < lines.length &&
        lines[prev.line].line.page !== lines[prev.line + 1].line.page;
      if (mark && (prev.run >= LIMIT || pageEnd)) return;
      const fragment = last && prev.mark && !multipleWords(prev.position, n);
      // Bei der Nachkorrektur möglichst die Zeilenzahl und bereits geprüfte
      // Trennungen erhalten. Sonst verschieben sich nachfolgende Seiten erneut.
      const score = prev.score + cost(alignment !== "JUSTIFY", width, used, space, last, fragment) +
        (mark ? mark.weight + (prev.run ? 0.19 : 0) : 0) +
        (retain ? (last && prev.line >= lines.length ? 20 : 0) - (mark ? 0.5 : 0) : 0);
      if (!Number.isFinite(score)) return;
      const run = mark || existing ? Math.min(LIMIT, prev.run + 1) : 0;
      const count = prev.count + Number(!!mark);
      let next = states.get(position);
      if (!next) states.set(position, next = new Map());
      const key = run + (spansPages ? (LIMIT + 1) * prev.line : 0);
      const old = next.get(key);
      if (!old || score < old.score || (score === old.score && count < old.count)) {
        next.set(key, { score, run, count, line: prev.line + 1, position, mark: !!mark, prev });
      }
    }
    let scan = MAX_SCAN, transitions = MAX_TRANSITIONS;
    for (let start = 0; start < n; start++) {
      const paths = states.get(start);
      if (!paths) continue;
      states.delete(start); // Alle Übergänge führen strikt nach rechts.
      const width = widthFor(start === 0 ? 0 : 1);
      if (!(width > 0)) continue;
      const base = sum[start];
      let end = start, trimmed = start;
      // Letzter natürlicher Umbruch, der auch ohne neue Zeichen passt.
      let j = start;
      for (; j < n; j++) {
        if (sum[j] - base > width) break;
        if (text[j] === " ") {
          trimmed = j;
          while (text[j + 1] === " ") j++;
          end = j + 1;
        } else if ((text[j] === SHY || HYPHEN.test(text[j])) && sum[j + 1] - base <= width) {
          end = trimmed = j + 1;
        }
      }
      if ((scan -= j - start + 1) < 0) return [];
      if (sum[n] - base <= width) end = trimmed = n;
      if (end === start) continue; // Kein erzwungener Umbruch mitten im Wort.
      // Alle Pfade an diesem Zeilenanfang haben dieselben möglichen Trennstellen.
      // Nur im folgenden Wort kann ein Strich ein anderes Zeilenende erzwingen.
      const choices = [];
      for (let p = end + 1; p < j && p < n; p++) {
        const mark = marks.get(p);
        if (!mark || sum[p] - base + mark.extra + safety > width || !multipleWords(start, p)) continue;
        choices.push(p);
      }
      // Nie den bis hierher günstigsten Teilplan verwenden. Bei Überlast den
      // vollständigen Absatz ohne zusätzliche Striche belassen.
      if ((transitions -= paths.size * (1 + choices.length)) < 0) return [];
      for (const prev of paths.values()) {
        relax(prev, end, sum[trimmed] - base, spaces[trimmed] - spaces[start],
          null, HYPHEN.test(text[trimmed - 1]), width);
        for (const p of choices) {
          const mark = marks.get(p);
          relax(prev, p, sum[p] - base + mark.extra, spaces[p] - spaces[start], mark, false, width);
        }
      }
    }
    const result = [];
    let best = Array.from(states.get(n)?.values() || []).sort((a, b) => a.score - b.score || a.count - b.count)[0];
    for (; best; best = best.prev) if (best.mark) result.push(best.position);
    return result.reverse();
  }

  // Nach dem Seitenumbruch kann sich die letzte Zeile einer Seite verschieben.
  // Nur eigene, exakt markierte Striche zählen, vorhandene Bindestriche bleiben unangetastet.
  function inspect(offsets, match) {
    const positions = new Map(offsets.map((p, i) => [p + i + 1, p]));
    let run = 0, longest = 0;
    const pageEnds = [];
    for (let i = 0; i < match.lines.length - 1; i++) {
      const line = match.lines[i];
      if (!positions.has(line.end)) { run = 0; continue; }
      longest = Math.max(longest, ++run);
      if (line.line.page !== match.lines[i + 1].line.page) pageEnds.push(positions.get(line.end));
    }
    return { longest, pageEnds };
  }

  const api = { choose, inspect, penalty, LIMIT };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwiseTypography = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
