// Hyphenwise Stufe 0 – ordnet die Zeilen des PDF den Absätzen des Dokuments zu.
// Ein Absatz gilt nur dann als zugeordnet, wenn seine Zeilen hintereinander genau seinen Text ergeben.
// Zwischen zwei Zeilen eines Absatzes dürfen nur an einem Seitenwechsel fremde Zeilen stehen
// (Kopf- und Fußzeilen, Fußnoten). Alles andere bleibt unzugeordnet und wird nicht getrennt.
(function (root) {
  "use strict";

  const BULLET_MAX = 4; // so viele Zeichen darf ein Aufzählungszeichen vor dem Absatztext belegen
  const FOREIGN_MAX = 40; // so viele fremde Zeilen dürfen an einem Seitenwechsel übersprungen werden

  /**
   * @param {{id: string, text: string}[]} paragraphs  Absätze in Lesereihenfolge, Text ohne Absatzende
   * @param {{page: number, text: string, items: any[]}[]} lines  Zeilen des PDF in Stromreihenfolge
   * @returns {Map<string, {lines: {line: any, start: number, end: number, skip: number}[]}>}
   */
  function alignParagraphs(paragraphs, lines) {
    const result = new Map();
    let cursor = 0;
    for (const p of paragraphs) {
      const T = p.text;
      if (!T.trim()) continue;
      const match = matchAt(T, lines, cursor);
      if (match) {
        result.set(p.id, match);
        cursor = match.next;
      }
    }
    return result;
  }

  function matchAt(T, lines, cursor) {
    // Lange Absätze sind praktisch eindeutig und dürfen weit voraus gesucht werden, damit ein nicht
    // zuordenbarer Block (Inhaltsverzeichnis, Tabulatorlisten) nicht den Rest des Dokuments abhängt.
    const SEARCH = T.length >= 40 ? lines.length : 80;
    for (let li = cursor; li < Math.min(lines.length, cursor + SEARCH); li++) {
      const first = lines[li];
      let skip = -1;
      for (let k = 0; k <= BULLET_MAX && k < first.text.length; k++) {
        if (consumed(T, 0, first.text.slice(k)) > 0) { skip = k; break; }
      }
      if (skip < 0) continue;
      if (skip > 0 && /\p{L}/u.test(first.text.slice(0, skip))) continue; // nur Aufzählungszeichen, kein Text
      const used = [];
      const firstLen = consumed(T, 0, first.text.slice(skip));
      used.push({ line: first, start: 0, end: firstLen, skip });
      let off = firstLen;
      let j = li + 1;
      let ok = true;
      while (off < T.length) {
        let found = false;
        const lastPage = lines[j - 1].page;
        for (let k = j; k < lines.length && k < j + FOREIGN_MAX; k++) {
          const cand = lines[k];
          // Fremde Zeilen (Fußnoten und Fußzeile am Seitenende, Kopfzeile oben) dürfen nur an einem
          // Seitenwechsel dazwischen stehen: Nach einer übersprungenen Zeile muss es auf der nächsten Seite
          // weitergehen, nie auf derselben.
          if (k > j && cand.page === lastPage) continue;
          if (cand.page > lastPage + 1) break;
          const n = consumed(T, off, cand.text);
          if (n > 0) {
            used.push({ line: cand, start: off, end: off + n, skip: 0 });
            off += n;
            j = k + 1;
            found = true;
            break;
          }
        }
        if (!found) { ok = false; break; }
      }
      if (ok) return { lines: used, next: j };
      return null; // Anfang passte, Rest nicht: Absatz bleibt unzugeordnet
    }
    return null;
  }

  /**
   * Wie viele Zeichen von T ab off die Zeile abdeckt; -1, wenn sie nicht passt. Am Absatzende darf die
   * Zeile Leerraum zusätzlich tragen (Docs zeichnet das Absatzende als Leerzeichen).
   */
  function consumed(T, off, lineText) {
    if (!lineText) return -1;
    if (T.startsWith(lineText, off)) return lineText.length;
    const rest = T.slice(off);
    if (rest && lineText.startsWith(rest) && /^\s+$/.test(lineText.slice(rest.length))) return rest.length;
    return -1;
  }

  /**
   * Zeilenenden eines zugeordneten Absatzes als Offsets im Absatztext (Beginn der Folgezeile).
   * @returns {number[]}
   */
  function lineBreaks(match) {
    return match.lines.slice(1).map((l) => l.start);
  }

  const api = { alignParagraphs, lineBreaks };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HyphenwiseAlign = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
