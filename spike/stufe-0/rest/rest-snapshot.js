// Erprobung über REST: baut aus der JSON-Antwort von documents.get dieselbe Absatzliste, die
// getSnapshot() in addon/Code.gs liefert, mit denselben Ausschlussregeln. Dazu der Dokumentindex, an dem
// jeder Absatz beginnt, damit Schreib- und Rücknahmeanfragen über REST gestellt werden können.
"use strict";

function textOfRuns(elements) {
  return elements.map((e) => (e.textRun ? e.textRun.content : "")).join("");
}

/** Apps-Script-Ausrichtung zu einem REST-Wert (null, wenn nicht gesetzt). */
const ALIGN = { START: "LEFT", JUSTIFIED: "JUSTIFY", CENTER: "CENTER", END: "RIGHT" };

/**
 * @param {object} doc  Antwort von documents.get (Feld content)
 * @returns {{snapshot: object, startIndex: number[]}}
 */
function buildSnapshot(doc) {
  const tab = doc.tabs ? doc.tabs[0].documentTab : doc;
  const style = tab.documentStyle;
  const pageWidth = style.pageSize.width.magnitude;
  const marginRight = style.marginRight.magnitude;
  const paragraphs = [];
  const startIndex = [];
  let footnote = 0;
  let tables = 0;

  // Wie in Code.gs entscheidet der nächste Vorfahr: Tabellenzelle (inTable) oder Verzeichnis (inToc,
  // dann gilt der Absatz auch in einer Tabelle nicht als Zelle, weil Code.gs dort schon abbricht).
  function visit(content, inTable, inToc) {
    for (const el of content) {
      if (el.table) {
        tables++;
        for (const row of el.table.tableRows) for (const cell of row.tableCells) visit(cell.content, true, false);
        continue;
      }
      if (el.tableOfContents) { visit(el.tableOfContents.content, false, true); continue; }
      if (!el.paragraph) continue;
      const p = el.paragraph;
      const ps = p.paragraphStyle || {};
      let raw = textOfRuns(p.elements);
      if (raw.endsWith("\n")) raw = raw.slice(0, -1);
      const item = { key: paragraphs.length, text: raw, skip: inToc ? "inhaltsverzeichnis" : null };
      // Absatzteile wie in Apps Script: aufeinanderfolgende Textläufe bilden ein Text-Element
      let align = "";
      let children = 0;
      let lastWasText = false;
      for (const e of p.elements) {
        if (e.textRun) {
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
        else align += "￼";
        if (!item.skip) item.skip = "nicht-nur-text";
      }
      item.alignText = align;
      if (children > 1 && !item.skip) item.skip = "mehrere-textteile";
      if (/[\r\n\u000b]/.test(item.text)) item.skip = item.skip || "zeilenumbruch";
      const named = ps.namedStyleType || "NORMAL_TEXT";
      if (named !== "NORMAL_TEXT") item.skip = item.skip || "ueberschrift";
      item.alignment = ps.alignment ? ALIGN[ps.alignment] || ps.alignment : "null";
      if (item.alignment !== "null" && item.alignment !== "LEFT" && item.alignment !== "JUSTIFY") item.skip = item.skip || "ausrichtung";
      if (!inTable) item.rightEdge = pageWidth - marginRight - (ps.indentEnd && ps.indentEnd.magnitude ? ps.indentEnd.magnitude : 0);
      item.inTable = inTable;
      paragraphs.push(item);
      startIndex.push(el.startIndex);
    }
  }

  visit(tab.body.content, false, false);
  return { snapshot: { paragraphs, pageWidth, marginRight, tables, tabs: doc.tabs ? doc.tabs.length : 1, tabId: null }, startIndex };
}

module.exports = { buildSnapshot };
