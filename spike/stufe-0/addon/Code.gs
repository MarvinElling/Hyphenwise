// Hyphenwise Stufe 0 – Wegwerf-Probe als an das Dokument gebundenes Apps-Script.
// Nur in KOPIEN von Dokumenten verwenden. Rechte laut appsscript.json: nur dieses Dokument und
// Seitenleiste anzeigen. Die Seitenleiste rechnet; hier wird nur gelesen, geschrieben und exportiert.
// Ergebnisse enthalten keinen Dokumenttext, damit der Bericht weitergegeben werden kann.

var RANGE_NAME = 'hyphenwise';
var PROBE_NAME = 'hyphenwise-probe';
var BENCH_NAME = 'hyphenwise-bench';

// Menü unter "Erweiterungen"; funktioniert als gebundenes Skript und als Test-Bereitstellung.
function onOpen(e) {
  DocumentApp.getUi()
    .createAddonMenu()
    .addItem('Seitenleiste öffnen', 'showSidebar')
    .addToUi();
}

function onInstall(e) {
  onOpen(e);
}

function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar').setTitle('Hyphenwise – Stufe 0');
  DocumentApp.getUi().showSidebar(html);
}

/** Zahl der Tabs (mit Unter-Tabs) und Kennung des aktiven Tabs; null, wenn die Schnittstelle fehlt. */
function tabInfo(doc) {
  try {
    var count = 0;
    var walk = function (tabs) {
      for (var i = 0; i < tabs.length; i++) { count++; walk(tabs[i].getChildTabs()); }
    };
    walk(doc.getTabs());
    var active = doc.getActiveTab();
    return { tabs: count, tabId: active ? active.getId() : null };
  } catch (err) {
    return { tabs: null, tabId: null };
  }
}

/**
 * Gibt die Absätze des aktiven Tabs zurück: text (zum Planen), alignText (zum Zuordnen, mit
 * Fußnotenziffern wie im PDF), Grund zum Auslassen und rechter Rand für Fließtext.
 */
function getSnapshot() {
  var t0 = Date.now();
  var doc = DocumentApp.getActiveDocument();
  var body = doc.getBody();
  var pageWidth = body.getPageWidth();
  var marginRight = body.getMarginRight();
  var paras = body.getParagraphs();
  var out = [];
  var footnote = 0;
  for (var i = 0; i < paras.length; i++) {
    var p = paras[i];
    var item = { key: i, text: p.getText(), skip: null };
    var parent = p.getParent();
    var inTable = false;
    while (parent) {
      var type = parent.getType();
      if (type === DocumentApp.ElementType.TABLE_CELL) { inTable = true; break; }
      if (type === DocumentApp.ElementType.TABLE_OF_CONTENTS) { item.skip = 'inhaltsverzeichnis'; break; }
      if (type === DocumentApp.ElementType.BODY_SECTION) break;
      parent = parent.getParent();
    }
    var align = '';
    for (var c = 0; c < p.getNumChildren(); c++) {
      var child = p.getChild(c);
      var ct = child.getType();
      if (ct === DocumentApp.ElementType.TEXT) align += child.asText().getText();
      else if (ct === DocumentApp.ElementType.FOOTNOTE) { footnote++; align += String(footnote); }
      else align += '\uFFFC';
      if (ct !== DocumentApp.ElementType.TEXT && !item.skip) item.skip = 'nicht-nur-text';
    }
    item.alignText = align;
    if (p.getNumChildren() > 1 && !item.skip) item.skip = 'mehrere-textteile';
    if (/[\r\n\u000b]/.test(item.text)) item.skip = item.skip || 'zeilenumbruch';
    var heading = p.getHeading();
    if (heading === null) item.skip = item.skip || 'ueberschrift-unbekannt';
    else if (heading !== DocumentApp.ParagraphHeading.NORMAL) item.skip = item.skip || 'ueberschrift';
    item.alignment = String(p.getAlignment());
    if (item.alignment !== 'null' && item.alignment !== 'LEFT' && item.alignment !== 'JUSTIFY') item.skip = item.skip || 'ausrichtung';
    if (!inTable) {
      if (pageWidth === null || marginRight === null) item.skip = item.skip || 'seitenmass-unbekannt';
      else item.rightEdge = pageWidth - marginRight - (p.getIndentEnd() || 0);
    }
    item.inTable = inTable;
    out.push(item);
  }
  var tabs = tabInfo(doc);
  return {
    paragraphs: out, pageWidth: pageWidth, marginRight: marginRight, tables: body.getTables().length,
    tabs: tabs.tabs, tabId: tabs.tabId, ms: Date.now() - t0
  };
}

/** PDF des aktuellen Stands als Base64. */
function exportPdf() {
  var t0 = Date.now();
  var blob = DocumentApp.getActiveDocument().getAs('application/pdf');
  var bytes = blob.getBytes();
  return { base64: Utilities.base64Encode(bytes), bytes: bytes.length, ms: Date.now() - t0 };
}

/**
 * Setzt Trennstriche. edits: [{key, expect, offsets}] – offsets im Text vor dem Setzen, aufsteigend.
 * Jeder Strich bekommt sofort nach dem Einfügen einen benannten Bereich, damit "Entfernen" ihn auch nach
 * einem Abbruch findet. Von hinten nach vorn eingefügt: frühere Bereiche wandern mit dem Text.
 * ids[key] steht in aufsteigender Reihenfolge der Offsets.
 */
function applyHyphens(edits) {
  var t0 = Date.now();
  var doc = DocumentApp.getActiveDocument();
  var paras = doc.getBody().getParagraphs();
  var result = { applied: 0, skipped: [], failed: [], ids: {} };
  for (var e = 0; e < edits.length; e++) {
    var edit = edits[e];
    var p = paras[edit.key];
    if (!p || p.getText() !== edit.expect || p.getNumChildren() !== 1) { result.skipped.push(edit.key); continue; }
    var text = p.getChild(0).asText();
    var len = text.getText().length;
    var bad = edit.offsets.some(function (o) { return !(o > 0 && o < len); });
    if (bad) { result.skipped.push(edit.key); continue; }
    var desc = edit.offsets.slice().sort(function (a, b) { return b - a; });
    var ids = [];
    try {
      for (var k = 0; k < desc.length; k++) {
        text.insertText(desc[k], '-');
        ids.push(doc.addNamedRange(RANGE_NAME, doc.newRange().addElement(text, desc[k], desc[k]).build()).getId());
        result.applied++;
      }
    } catch (err) {
      result.failed.push({ key: edit.key, done: ids.length, error: String(err) });
    }
    result.ids[edit.key] = ids.reverse();
  }
  result.ms = Date.now() - t0;
  return result;
}

/**
 * Entfernt eigene Zeichen über ihre benannten Bereiche; ohne ids alle von Hyphenwise (Striche und
 * Probenreste). Ein Bereich wird erst nach dem Löschen seines Zeichens entfernt. Bereiche, die nicht
 * mehr genau auf ihrem Zeichen liegen, werden gezählt; ihr Zeichen bleibt stehen. Bei einer Rücknahme
 * (ids gegeben) bleiben sie erhalten, bei der vollen Bereinigung werden sie entfernt.
 */
function removeHyphens(ids) {
  var t0 = Date.now();
  var doc = DocumentApp.getActiveDocument();
  var wanted = null;
  if (ids) { wanted = {}; for (var i = 0; i < ids.length; i++) wanted[ids[i]] = true; }
  var groups = [[RANGE_NAME, '-'], [PROBE_NAME, '\u00AD']];
  var hits = [];
  var foreign = 0;
  for (var g = 0; g < groups.length; g++) {
    var ranges = doc.getNamedRanges(groups[g][0]);
    for (var r = 0; r < ranges.length; r++) {
      var nr = ranges[r];
      if (wanted && !wanted[nr.getId()]) continue;
      var els = nr.getRange().getRangeElements();
      var hit = null;
      if (els.length === 1) {
        var el = els[0];
        if (el.isPartial() && el.getElement().getType() === DocumentApp.ElementType.TEXT) {
          var t = el.getElement().asText();
          var s = el.getStartOffset();
          if (el.getEndOffsetInclusive() === s && t.getText().charAt(s) === groups[g][1]) hit = { text: t, at: s, range: nr };
        }
      }
      if (hit) hits.push(hit);
      else {
        foreign++;
        // Volle Bereinigung: auch verschobene Markierungen entfernen, sonst sperren sie jeden neuen Lauf
        if (!wanted) nr.remove();
      }
    }
  }
  // Von hinten nach vorn löschen, damit die Offsets innerhalb eines Textelements gültig bleiben
  hits.sort(function (a, b) { return b.at - a.at; });
  for (var h = 0; h < hits.length; h++) {
    hits[h].text.deleteText(hits[h].at, hits[h].at);
    hits[h].range.remove();
  }
  return { removed: hits.length, notHyphen: foreign, ms: Date.now() - t0 };
}

/** Kriterium 1, Teil 1: drei weiche Trennstriche über DocumentApp in das erste lange Wort schreiben. */
function probeInsertSoftHyphens() {
  var doc = DocumentApp.getActiveDocument();
  var paras = doc.getBody().getParagraphs();
  for (var i = 0; i < paras.length; i++) {
    var p = paras[i];
    if (p.getNumChildren() !== 1 || p.getChild(0).getType() !== DocumentApp.ElementType.TEXT) continue;
    var s = p.getText();
    var m = s.match(/[A-Za-zÄÖÜäöüß]{12,}/);
    if (!m) continue;
    var text = p.getChild(0).asText();
    var before = (s.match(/\u00AD/g) || []).length;
    var at = [m.index + 9, m.index + 6, m.index + 3]; // von hinten nach vorn
    var ids = [];
    for (var k = 0; k < at.length; k++) {
      text.insertText(at[k], '\u00AD');
      ids.push(doc.addNamedRange(PROBE_NAME, doc.newRange().addElement(text, at[k], at[k]).build()).getId());
    }
    return { key: i, inserted: (p.getText().match(/\u00AD/g) || []).length - before, ids: ids };
  }
  return { key: null };
}

/** Schläft sec Sekunden: zeigt, ob ein Aufruf aus der Seitenleiste länger als 30 Sekunden dauern darf. */
function sleepProbe(sec) {
  var t0 = Date.now();
  Utilities.sleep(sec * 1000);
  return { ms: Date.now() - t0 };
}

/** Misst, wie lange das Anlegen und Löschen von n benannten Bereichen dauert (ohne Textänderung). */
function benchmarkNamedRanges(n) {
  var doc = DocumentApp.getActiveDocument();
  var paras = doc.getBody().getParagraphs();
  var text = null;
  for (var i = 0; i < paras.length && !text; i++) {
    if (paras[i].getNumChildren() === 1 && paras[i].getChild(0).getType() === DocumentApp.ElementType.TEXT && paras[i].getText().length > 20) text = paras[i].getChild(0).asText();
  }
  if (!text) return { error: 'kein Absatz' };
  var len = text.getText().length;
  var t0 = Date.now();
  for (var k = 0; k < n; k++) {
    var at = k % len;
    doc.addNamedRange(BENCH_NAME, doc.newRange().addElement(text, at, at).build());
  }
  var tAdd = Date.now() - t0;
  var t1 = Date.now();
  var list = doc.getNamedRanges(BENCH_NAME);
  var tGet = Date.now() - t1;
  var t2 = Date.now();
  for (var r = 0; r < list.length; r++) list[r].remove();
  return { n: n, addMs: tAdd, getMs: tGet, removeMs: Date.now() - t2, found: list.length };
}

/** Zählt verbliebene Bereiche und weiche Trennstriche, damit der Bericht Reste zeigt. */
function countLeftovers() {
  var doc = DocumentApp.getActiveDocument();
  var text = doc.getBody().getText();
  return {
    ranges: doc.getNamedRanges(RANGE_NAME).length,
    probeRanges: doc.getNamedRanges(PROBE_NAME).length,
    benchRanges: doc.getNamedRanges(BENCH_NAME).length,
    softHyphens: (text.match(/\u00AD/g) || []).length
  };
}
