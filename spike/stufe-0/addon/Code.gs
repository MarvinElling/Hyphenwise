// Hyphenwise. Quellen sind ausnahmslos schreibgeschützt.
// Über google.script.run sind ausschließlich Funktionen ohne abschließenden Unterstrich erreichbar.
var TEST_SOURCES_ = []; // BUILD_SOURCE_HASHES
var WORKSPACE_RELEASE_ = false; // BUILD_RELEASE
var RUN_KEY_ = 'hyphenwise.v1.run';
var PREFIX_ = 'hyphenwise.v1.';

function onOpen(e) {
  DocumentApp.getUi().createAddonMenu().addItem(ui_('Seitenleiste öffnen','Open sidebar'), 'showSidebar').addToUi();
}

function ui_(de,en) {
  return WORKSPACE_RELEASE_ && typeof Session !== 'undefined' && !/^de/i.test(Session.getActiveUserLocale()) ? en : de;
}

function onInstall(e) { onOpen(e); }

function showSidebar() {
  DocumentApp.getUi().showSidebar(HtmlService.createHtmlOutputFromFile('Sidebar').setTitle('Hyphenwise'));
}

// Statische, komprimierte Wortliste. Es werden keine Suchwörter übertragen.
function getSurnameIndex() {
  return ''; // BUILD_SURNAMES
}

// Die Workspace-Karte holt die Google-Einzelfreigabe ein. Alle Dateioperationen
// verwenden die serverseitig aktive Datei. Vom Browser kommt keine Ziel-ID.
function requestCurrentFile() {
  return CardService.newEditorFileScopeActionResponseBuilder().requestFileScopeForActiveDocument().build();
}

function documentUrl_(id) {
  check_(/^[a-zA-Z0-9_-]{20,128}$/.test(id), 'COPY');
  return 'https://docs.google.com/document/d/' + id + '/edit';
}

// Getrennte Belege für Quelle und Arbeitskopien. Nur der Server erzeugt die
// Auftragskennung. Vor dem Drive-Aufruf steht sie dauerhaft im Nutzerkonto.
var SOURCE_KEY_ = 'hyphenwise.work.v1.source.';
var COPY_KEY_ = 'hyphenwise.work.v1.copy.';
var DOC_MIME_ = 'application/vnd.google-apps.document';

function isSource_(key) {
  return WORKSPACE_RELEASE_ ? !readWork_(COPY_KEY_ + key) : TEST_SOURCES_.indexOf(key) !== -1;
}

function readWork_(key) {
  var raw = PropertiesService.getUserProperties().getProperty(key);
  return raw ? JSON.parse(raw) : null;
}

function writeWork_(key, value) {
  var props = PropertiesService.getUserProperties(), data = JSON.stringify(value);
  props.setProperty(key, data);
  check_(props.getProperty(key) === data, 'CONFLICT');
}

function privateFile_(id, job) {
  var file = Drive.Files.get(id, {
    fields: 'id,mimeType,ownedByMe,shared,trashed,capabilities(canEdit),appProperties'
  });
  return file.id === id && file.mimeType === DOC_MIME_ && file.ownedByMe === true &&
    file.shared === false && file.trashed === false && file.capabilities.canEdit === true &&
    !!file.appProperties && file.appProperties.hwSource === job.source && file.appProperties.hwJob === job.ticket;
}

function writableCopy_(id) {
  var key = hash_(id);
  if ((!WORKSPACE_RELEASE_ && !TEST_SOURCES_.length) || TEST_SOURCES_.indexOf(key) !== -1) return false;
  var receipt = readWork_(COPY_KEY_ + key);
  if (!receipt || receipt.target !== key || receipt.source === key || !/^[a-f0-9]{64}$/.test(receipt.source) ||
      !receipt.ticket || !isSource_(receipt.source)) return false;
  return privateFile_(id, receipt);
}

function getWorkspace() {
  var id = DocumentApp.getActiveDocument().getId(), source = hash_(id);
  if (!isSource_(source)) {
    try {
      if (writableCopy_(id)) return { mode: 'copy' };
    } catch (e) { /* Ohne positive Prüfung gesperrt. */ }
    return { mode: 'readonly', message: 'Nur eine bestätigte, private Arbeitskopie kann bearbeitet werden.' };
  }
  var job = readWork_(SOURCE_KEY_ + source);
  var state = { mode: 'source', ticket: job ? job.ticket : 'first' };
  if (!job && WORKSPACE_RELEASE_) {
    try {
      var props = Drive.Files.get(id, { fields: 'appProperties' }).appProperties;
      if (props && (props.hwJob || props.hwSource)) return {
        mode: 'readonly', reason: 'UNLINKED', message: 'Keine aktive Zuordnung für diese Kopie. Bitte im Original beginnen.'
      };
    } catch (e) { /* Ohne Einzelfreigabe fragt die Karte nach der Auswahl. */ }
  }
  if (job) {
    check_(job.source === source, 'COPY');
    if (job.phase === 'creating') state.pending = true;
    if (job.phase === 'ready') {
      try {
        if (writableCopy_(job.copy)) {
          state.url = documentUrl_(job.copy);
          state.outdated = true;
          var rev = Docs.Documents.get(id, { fields: 'revisionId' }).revisionId;
          state.outdated = !job.original || !rev || hash_(rev) !== job.original;
        }
      } catch (e) { /* Eine unzugängliche Kopie nicht verlinken. */ }
      if (!state.url) state.message = 'Letzte Kopie nicht mehr als privat bestätigt. Bitte neu erstellen.';
    }
    if (job.phase === 'rejected') state.message = 'Kopie nicht bestätigt. Bitte aus dem Original neu erstellen.';
  }
  return state;
}

function validateContent_(content) {
  var style = content && content.documentStyle;
  check_(style && style.pageSize && style.pageSize.width && style.marginRight &&
    style.pageSize.width.magnitude > 0 && style.marginRight.magnitude < style.pageSize.width.magnitude &&
    (!style.documentMode || style.documentMode.mode !== 'PAGELESS'), 'PAGES');
  var pending = [content];
  while (pending.length) {
    var obj = pending.pop();
    Object.keys(obj).forEach(function (k) {
      var value = obj[k];
      if (k === 'columnProperties') check_(!value || value.length <= 1, 'COLUMNS');
      check_(!/^suggested/.test(k) || !value || !Object.keys(value).length, 'SUGGESTIONS');
      if (value && typeof value === 'object') pending.push(value);
    });
  }
}

// Vergleicht Textläufe im Hauptteil einschließlich Tabellen. Google vergibt
// beim Kopieren neue interne IDs. Die Layoutprüfung läuft separat auf der Kopie.
function copyProof_(id) {
  var doc = Docs.Documents.get(id, { includeTabsContent: true, suggestionsViewMode: 'SUGGESTIONS_INLINE' });
  check_(doc.documentId === id && doc.revisionId && doc.tabs && doc.tabs.length === 1 &&
    !(doc.tabs[0].childTabs || []).length, 'TABS');
  var runs = [];
  function walk(value) {
    if (!value || typeof value !== 'object') return;
    if (value.textRun) runs.push(value.textRun.content);
    Object.keys(value).forEach(function (k) {
      var child = value[k];
      check_(!/^suggested/.test(k) || !child || !Object.keys(child).length, 'SUGGESTIONS');
      walk(child);
    });
  }
  var content = doc.tabs[0].documentTab;
  check_(content && content.body && content.body.content, 'COPY');
  validateContent_(content);
  check_(!Object.keys(content.namedRanges || {}).some(function (n) {
    return n === 'hyphenwise' || n === 'hyphenwise-probe' || n.indexOf(PREFIX_) === 0;
  }), 'MARKS');
  walk(content.body);
  check_(runs.length > 0, 'COPY');
  return { revision: hash_(doc.revisionId), text: hash_(JSON.stringify(runs)) };
}

function beginCopy_(id, source) {
  var file = Drive.Files.get(id, { fields: 'id,name,mimeType,trashed,capabilities(canCopy),appProperties' });
  check_(file.id === id && file.mimeType === DOC_MIME_ && file.trashed === false &&
    file.capabilities.canCopy === true && !(file.appProperties && (file.appProperties.hwJob || file.appProperties.hwSource)), 'SOURCE');
  var proof = copyProof_(id);
  var job = { source: source, ticket: Utilities.getUuid(), phase: 'creating', proof: proof };
  writeWork_(SOURCE_KEY_ + source, job);
  var result = Drive.Files.copy({
    name: ui_('Hyphenwise – Arbeitskopie – ','Hyphenwise – Working copy – ') + file.name,
    parents: ['root'], appProperties: { hwSource: source, hwJob: job.ticket }
  }, id, { ignoreDefaultVisibility: true, fields: 'id' });
  check_(result.id, 'COPY');
  job.copy = result.id;
  writeWork_(SOURCE_KEY_ + source, job);
  return job;
}

function finishCopy_(id, job) {
  if (!job.copy) {
    // Die Anfrage könnte trotz einer verlorenen Antwort erfolgreich gewesen sein.
    check_(/^[0-9a-f-]{36}$/i.test(job.ticket), 'COPY');
    var found = Drive.Files.list({
      q: "trashed = false and appProperties has { key='hwJob' and value='" + job.ticket + "' }",
      fields: 'nextPageToken,files(id)', pageSize: 2, spaces: 'drive'
    });
    check_(!found.nextPageToken && found.files && found.files.length === 1, 'PENDING');
    job.copy = found.files[0].id;
  }
  var target = hash_(job.copy);
  documentUrl_(job.copy);
  var ok = target !== job.source && TEST_SOURCES_.indexOf(target) === -1 &&
    !readWork_(SOURCE_KEY_ + target) && privateFile_(job.copy, job) &&
    copyProof_(job.copy).text === job.proof.text && copyProof_(id).revision === job.proof.revision;
  if (ok) job.original = job.proof.revision;
  job.phase = ok ? 'ready' : 'rejected';
  delete job.proof;
  // Erst den Auftrag abschließen. Ein Abbruch davor darf nie einen
  // Schreibbeleg hinterlassen. Fehlt der letzte Beleg, bleibt das Ziel gesperrt.
  writeWork_(SOURCE_KEY_ + job.source, job);
  if (ok) writeWork_(COPY_KEY_ + target, { target: target, source: job.source, ticket: job.ticket, clean: true });
}

function createWorkingCopy(ticket) {
  var lock = LockService.getUserLock();
  if (!lock.tryLock(3000)) return { message: 'Kopiervorgang läuft. Bitte den Status erneut prüfen.' };
  try {
    var id = DocumentApp.getActiveDocument().getId(), source = hash_(id);
    check_(isSource_(source), 'SOURCE');
    var job = readWork_(SOURCE_KEY_ + source);
    if (job && job.phase === 'creating') {
      check_(job.source === source, 'COPY');
    } else {
      // Ein zweiter Klick mit demselben Ticket gibt nur den aktuellen Stand zurück.
      if (ticket !== (job ? job.ticket : 'first')) return getWorkspace();
      job = beginCopy_(id, source);
    }
    finishCopy_(id, job);
    return getWorkspace();
  } catch (err) {
    var messages = {
      HW_COLUMNS: 'Mehrspaltige Abschnitte werden noch nicht unterstützt.',
      HW_PAGES: 'Bitte ein Dokument mit Seitenformat verwenden.',
      HW_MARKS: 'Die Datei enthält Markierungen eines früheren Laufs. Bitte das Original verwenden.',
      HW_SOURCE: 'Datei nicht kopierbar. Freigabe und Kopierrechte am Original prüfen.',
      HW_TABS: 'Bitte ein Dokument mit genau einem Tab verwenden.',
      HW_SUGGESTIONS: 'Offene Änderungsvorschläge im Text verhindern die Kopie.',
      HW_PENDING: 'Noch keine eindeutige Kopie gefunden. Bitte später erneut prüfen.'
    };
    return { errorCode: messages[err.message] ? err.message : '', message: messages[err.message] || 'Kopie nicht bestätigt. Dateizugriff und Status in Hyphenwise prüfen.' };
  } finally {
    lock.releaseLock();
  }
}

// Gibt nur die Zuordnung eines unbestätigten Auftrags auf. Weder frühere
// Kopien noch das Original werden verändert. Kein automatischer Neuversuch.
function abandonCopy(ticket) {
  var lock = LockService.getUserLock();
  check_(lock.tryLock(3000), 'BUSY');
  try {
    var source = hash_(DocumentApp.getActiveDocument().getId());
    var job = readWork_(SOURCE_KEY_ + source);
    check_(isSource_(source) && job && job.phase === 'creating' &&
      job.ticket === ticket && job.source === source, 'CONFLICT');
    writeWork_(SOURCE_KEY_ + source, { phase: 'rejected', source: source, ticket: Utilities.getUuid() });
    return getWorkspace();
  } finally { lock.releaseLock(); }
}

function workHome(e) {
  var section = CardService.newCardSection();
  function note(text) { section.addWidget(CardService.newTextParagraph().setText(text)); }
  function button(label, fn, params) {
    var action = CardService.newAction().setFunctionName(fn);
    if (params) action.setParameters(params);
    section.addWidget(CardService.newTextButton().setText(label).setOnClickAction(action));
  }
  var active = DocumentApp.getActiveDocument();
  if (!active) {
    note(ui_('Bitte ein Google-Dokument öffnen.', 'Open a Google document to begin.'));
  } else if (isSource_(hash_(active.getId())) && (!e || !e.docs || !e.docs.addonHasFileScopePermission)) {
    note(ui_('Für die private Arbeitskopie braucht Hyphenwise Zugriff auf dieses Dokument. Das Original bleibt unverändert.',
      'Select this document so Hyphenwise can make a private working copy. Your original stays unchanged.'));
    button(ui_('Dieses Dokument auswählen','Select this document'), 'requestCurrentFile');
  } else {
    var state = getWorkspace();
    if (state.mode === 'source') {
      note(ui_('<b>Geschütztes Original</b><br>Hyphenwise erstellt eine private Google-Docs-Datei direkt in „Meine Ablage“. Nur dort werden Trennungen gesetzt.',
        '<b>Protected original</b><br>Hyphenwise creates a private Google document in My Drive. Only the copy will be hyphenated.'));
      if (state.url) {
        note(state.outdated ? ui_('Der aktuelle Stand des Originals ist für die letzte Kopie nicht bestätigt. Bitte erstelle bei Änderungen eine neue Kopie.',
          'The last copy may be out of date. Create a new copy to include recent edits.') :
          ui_('Öffne Hyphenwise in der letzten Kopie. Spätere Änderungen werden nicht synchronisiert.',
          'Open Hyphenwise in your last copy. Subsequent changes are not synced.'));
        section.addWidget(CardService.newTextButton().setText(ui_('Arbeitskopie öffnen','Open working copy'))
          .setOpenLink(CardService.newOpenLink().setUrl(state.url)));
      }
      if (state.message) note(ui_(state.message,'Last copy not confirmed. Create another copy from the original.'));
      if (state.pending) note(ui_('Status prüfen sucht nach der Kopie. Auftrag aufgeben lässt eine eventuell vorhandene Datei unverändert.',
        'Check status looks for the copy. Discarding the request leaves any existing file unchanged.'));
      button(state.pending ? ui_('Status prüfen','Check status') : state.url ? ui_('Weitere Kopie erstellen','Create another copy') : ui_('Arbeitskopie erstellen','Create working copy'),
        'workCopyAction', { ticket: state.ticket });
      if (state.pending) button(ui_('Auftrag aufgeben','Discard request'), 'workAbandonAction', { ticket: state.ticket });
    } else if (state.mode === 'copy') {
      note(ui_('<b>Private Arbeitskopie</b><br>Die Silbentrennung betrifft nur diese Datei. Dein Original bleibt unverändert.',
        '<b>Private working copy</b><br>Hyphenation changes only this file. Your original stays unchanged.'));
      button(ui_('Silbentrennung öffnen','Open hyphenation'), 'workPanelAction');
    } else {
      note(ui_(state.message || 'Dieses Dokument ist nicht als private Arbeitskopie bestätigt.',
        'This file could not be verified as a private working copy. Return to the original.'));
    }
  }
  if (active && WORKSPACE_RELEASE_) button(ui_('Datenschutz und Zuordnungen','Privacy and records'), 'workDataAction');
  return CardService.newCardBuilder().addSection(section).build();
}

function workDataAction(e) {
  check_(WORKSPACE_RELEASE_, 'CONTEXT');
  var template = HtmlService.createHtmlOutputFromFile('Sidebar').getContent();
  check_(template.indexOf('<body>') !== -1, 'CONTEXT');
  var html = template.replace('<body>', '<body data-privacy="only">');
  DocumentApp.getUi().showSidebar(HtmlService.createHtmlOutput(html).setTitle('Hyphenwise'));
  return CardService.newActionResponseBuilder().setNotification(CardService.newNotification()
    .setText(ui_('Datenschutz geöffnet','Privacy opened'))).build();
}

function workAbandonAction(e) {
  var params = e.parameters || (e.commonEventObject && e.commonEventObject.parameters) || {};
  abandonCopy(params.ticket);
  return CardService.newActionResponseBuilder().setNavigation(CardService.newNavigation().updateCard(workHome(e))).build();
}

function workCopyAction(e) {
  var params = e.parameters || (e.commonEventObject && e.commonEventObject.parameters) || {};
  var result = createWorkingCopy(params.ticket);
  var response = CardService.newActionResponseBuilder();
  if (result.message) response.setNotification(CardService.newNotification().setText(ui_(result.message,
    'Copy not confirmed. Check access, page format, suggestions and the copy status.')));
  return response.setNavigation(CardService.newNavigation().updateCard(workHome(e))).build();
}

function workPanelAction(e) {
  check_(getWorkspace().mode === 'copy', 'COPY');
  // Die Host-Karte muss auch nach dem Wechsel zur HTML-Seitenleiste gültig bleiben.
  var response = CardService.newActionResponseBuilder()
    .setNavigation(CardService.newNavigation().updateCard(workHome(e))).build();
  showSidebar();
  return response;
}

function check_(ok, code) {
  if (!ok) throw new Error('HW_' + code);
}

function hash_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

// Sperre für konkurrierende Skriptaufrufe. Sie sperrt nicht die Eingaben anderer Bearbeiter.
function withDoc_(write, fn) {
  var lock = LockService.getDocumentLock() || LockService.getScriptLock();
  check_(lock.tryLock(3000), 'BUSY');
  var userLock;
  try {
    // Feste Reihenfolge. Die kontoweite Bereinigung nimmt nur die Nutzersperre.
    // Sie kann keinen Beleg zwischen Schreibprüfung und Journal entfernen.
    if (write) {
      var guard = LockService.getUserLock();
      check_(guard.tryLock(3000), 'BUSY');
      userLock = guard;
    }
    var doc = DocumentApp.getActiveDocument();
    var key = hash_(doc.getId());
    var allowed = writableCopy_(doc.getId());
    check_(!write || allowed, 'COPY');
    var ctx = { doc: doc, key: key, allowed: allowed, props: PropertiesService.getDocumentProperties() };
    check_(ctx.props, 'CONTEXT');
    if (allowed) {
      ctx.live = readLive_(ctx);
      ctx.tabId = ctx.live.snapshot.tabId;
    } else {
      // Ohne drive.file-Einzelfreigabe bleibt nur die lesende DocumentApp-Vorprüfung.
      var tabs = doc.getTabs();
      check_(tabs.length === 1 && !tabs[0].getChildTabs().length, 'TABS');
      ctx.tabId = tabs[0].getId();
      ctx.tab = tabs[0].asDocumentTab();
    }
    var raw = ctx.props.getProperty(RUN_KEY_);
    ctx.run = raw === null ? null : JSON.parse(raw);
    check_(!raw || (ctx.run && ctx.run.doc === key && ctx.run.tab === ctx.tabId && ctx.run.id), 'CONFLICT');
    return fn(ctx);
  } finally {
    if (userLock) userLock.releaseLock();
    lock.releaseLock();
  }
}

function attrs_(attrs) {
  return Object.keys(attrs).sort().map(function (k) { return [k, String(attrs[k])]; });
}

function snapshot_(ctx) {
  if (ctx.live) return ctx.live.snapshot;
  var t0 = Date.now();
  var body = ctx.tab.getBody();
  var pageWidth = body.getPageWidth();
  var marginRight = body.getMarginRight();
  check_(pageWidth > 0 && marginRight !== null && marginRight < pageWidth, 'PAGES');
  var paras = body.getParagraphs();
  var out = [], styles = [];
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
    var style = [attrs_(p.getAttributes())];
    for (var c = 0; c < p.getNumChildren(); c++) {
      var child = p.getChild(c);
      var ct = child.getType();
      style.push(String(ct));
      if (ct === DocumentApp.ElementType.TEXT) {
        var text = child.asText();
        var value = text.getText();
        align += value;
        if (value) {
          var indices = text.getTextAttributeIndices();
          for (var a = 0; a < indices.length; a++) {
            var attrs = text.getAttributes(indices[a]);
            if (attrs[DocumentApp.Attribute.LINK_URL]) item.skip = item.skip || 'link';
            style.push([indices[a], attrs_(attrs)]);
          }
        }
      } else {
        align += ct === DocumentApp.ElementType.FOOTNOTE ? String(++footnote) : '\uFFFC';
        item.skip = item.skip || 'nicht-nur-text';
      }
    }
    styles.push(style);
    item.alignText = align;
    if (p.getNumChildren() !== 1 && !item.skip) item.skip = 'mehrere-textteile';
    if (/[\r\n\u000b]/.test(item.text)) item.skip = item.skip || 'zeilenumbruch';
    var heading = p.getHeading();
    if (heading === null) item.skip = item.skip || 'ueberschrift-unbekannt';
    else if (heading !== DocumentApp.ParagraphHeading.NORMAL) item.skip = item.skip || 'ueberschrift';
    item.alignment = String(p.getAlignment());
    if (['null', 'LEFT', 'JUSTIFY'].indexOf(item.alignment) < 0) item.skip = item.skip || 'ausrichtung';
    if (!inTable) item.rightEdge = pageWidth - marginRight - (p.getIndentEnd() || 0);
    item.inTable = inTable;
    out.push(item);
  }
  var snap = { paragraphs: out, pageWidth: pageWidth, marginRight: marginRight,
    tables: body.getTables().length, tabs: 1, tabId: ctx.tabId };
  snap.proof = hash_(JSON.stringify([ctx.key, snap, styles, attrs_(body.getAttributes())]));
  snap.writable = ctx.allowed;
  snap.ms = Date.now() - t0;
  return snap;
}

// Absatzdaten und Ausgangs-PDF gemeinsam lesen. Kein zweiter Abruf der
// kompletten Dokumentstruktur für einen Export derselben Revision.
function getSnapshot(includePdf) {
  var t0 = Date.now();
  return withDoc_(false, function (ctx) {
    var snap = snapshot_(ctx);
    var status = leftover_(ctx);
    var result = Object.assign({}, snap, { status: status });
    if (includePdf === true && !status.blocked && !status.stage) result.pdf = renderPdf_(ctx);
    result.ms = Date.now() - t0;
    return result;
  });
}

// Exakt eine Docs-Antwort liefert Revision, Absatzindizes und Markierungen.
// Die opake Revision bleibt auf dem Server. Die Seitenleiste erhält nur den Beleg.
function readLive_(ctx) {
  var t0 = Date.now(), id = ctx.doc.getId();
  var data = Docs.Documents.get(id, { includeTabsContent: true, suggestionsViewMode: 'SUGGESTIONS_INLINE' });
  check_(data.documentId === id && data.revisionId, 'CONTEXT');
  check_(data.tabs && data.tabs.length === 1 && !(data.tabs[0].childTabs || []).length, 'TABS');
  var tab = data.tabs[0], content = tab.documentTab;
  // Der erweiterte Dienst lässt die ID beim einzigen Tab teils weg. Nur
  // bei eindeutigem Einzeltab die native Kennung des aktiven Dokuments nutzen.
  var tabId = tab.tabId;
  if (!tabId) {
    var nativeTabs = ctx.doc.getTabs();
    check_(nativeTabs.length === 1 && !nativeTabs[0].getChildTabs().length, 'TABS');
    tabId = nativeTabs[0].getId();
  }
  check_(tabId && (!ctx.tabId || tabId === ctx.tabId) && content, 'TABS');
  var style = content.documentStyle;
  validateContent_(content);
  var live = buildDocsSnapshot_(content);
  var snap = live.snapshot;
  snap.tabId = tabId;
  live.revision = data.revisionId;
  live.groups = content.namedRanges || {};
  // Objektfelder aus dem erweiterten Apps-Script-Dienst kommen in wechselnder Reihenfolge.
  var canonical = JSON.stringify([content.body, style], function (key, value) {
    check_(!/^suggested/.test(key) || !value || !Object.keys(value).length, 'SUGGESTIONS');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    var ordered = {};
    Object.keys(value).sort().forEach(function (k) { ordered[k] = value[k]; });
    return ordered;
  });
  live.layout = hash_(canonical);
  snap.proof = hash_(JSON.stringify([ctx.key, tabId, live.revision, live.layout]));
  snap.writable = true;
  snap.ms = Date.now() - t0;
  return live;
}

function pdfBytes_(ctx) {
  var bytes = ctx.doc.getAs('application/pdf').getBytes();
  check_(bytes.length <= 10 * 1024 * 1024, 'LIMIT');
  if (ctx.live) {
    var last = Docs.Documents.get(ctx.doc.getId(), { fields: 'revisionId' });
    check_(last.revisionId === ctx.live.revision, 'CHANGED');
    check_(writableCopy_(ctx.doc.getId()), 'COPY');
  }
  return bytes;
}

function renderPdf_(ctx) {
  var bytes = pdfBytes_(ctx);
  return { base64: Utilities.base64Encode(bytes), bytes: bytes.length };
}

function exportPdf(guard) {
  var t0 = Date.now();
  return withDoc_(false, function (ctx) {
    check_(guard && guard.tabId === ctx.tabId, 'TABS');
    if (ctx.run) checkRun_(ctx, guard);
    else check_(!guard.runId && guard.proof === snapshot_(ctx).proof, 'CHANGED');
    var result = renderPdf_(ctx);
    result.status = leftover_(ctx);
    result.ms = Date.now() - t0;
    return result;
  });
}

// Der Browser darf keine Datei hochladen oder ein Ziel bestimmen. Ein neuer
// Export muss bytegenau dem lokal geprüften PDF entsprechen. Nach einer
// verlorenen Antwort ausschließlich nach diesem Auftrag suchen.
function saveVerifiedPdf(guard, digest) {
  return withDoc_(true, function (ctx) {
    checkRun_(ctx, guard);
    var run = ctx.run;
    check_(run.stage === 'verified' && typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest), 'PDF');
    var fields = 'id,ownedByMe,shared,trashed,mimeType,sha256Checksum,appProperties';
    var file;
    if (run.pdfTicket) {
      check_(/^[0-9a-f-]{36}$/i.test(run.pdfTicket) && run.pdfDigest === digest, 'PDF');
      var result = Drive.Files.list({
        q: "trashed = false and appProperties has { key='hwPdf' and value='" + run.pdfTicket + "' }",
        fields: 'nextPageToken,files(' + fields + ')', pageSize: 2, spaces: 'drive'
      });
      check_(!result.nextPageToken && result.files && result.files.length === 1, 'PDF');
      file = result.files[0];
    } else {
      var bytes = pdfBytes_(ctx);
      var actual = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
        .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
      check_(actual === digest, 'PDF');
      run.pdfTicket = Utilities.getUuid();
      run.pdfDigest = digest;
      var name = 'Hyphenwise-' + digest.slice(0, 10) + '.pdf';
      var blob = Utilities.newBlob(bytes, 'application/pdf', name);
      check_(writableCopy_(ctx.doc.getId()), 'COPY');
      save_(ctx, run, 'verified');
      try {
        check_(writableCopy_(ctx.doc.getId()), 'COPY');
      } catch (access) {
        delete run.pdfTicket;
        delete run.pdfDigest;
        save_(ctx, run, 'verified');
        throw new Error('HW_COPY');
      }
      file = Drive.Files.create({
        name: name, mimeType: 'application/pdf', parents: ['root'], appProperties: { hwPdf: run.pdfTicket }
      }, blob, { ignoreDefaultVisibility: true, fields: fields });
    }
    function verifiedFile(candidate) {
      return candidate && candidate.shared === false && candidate.ownedByMe === true && candidate.trashed === false &&
        candidate.mimeType === 'application/pdf' && candidate.appProperties && candidate.appProperties.hwPdf === run.pdfTicket &&
        candidate.sha256Checksum === digest && typeof candidate.id === 'string' && /^[a-zA-Z0-9_-]{20,128}$/.test(candidate.id);
    }
    check_(verifiedFile(file) && writableCopy_(ctx.doc.getId()), 'PDF');
    // Eine frühere create- oder list-Antwort reicht als Freigabe nicht aus.
    var fileId = file.id;
    var current = Drive.Files.get(fileId, { fields: fields });
    check_(verifiedFile(current) && current.id === fileId, 'PDF');
    return { url: 'https://drive.google.com/file/d/' + fileId + '/view' };
  });
}

function save_(ctx, run, stage) {
  var data = null;
  if (run) {
    run.stage = stage;
    data = JSON.stringify(run);
    ctx.props.setProperty(RUN_KEY_, data);
  } else ctx.props.deleteProperty(RUN_KEY_);
  check_(ctx.props.getProperty(RUN_KEY_) === data, 'CONFLICT');
  ctx.run = run;
}

function plainHash_(snap) {
  return hash_(JSON.stringify(snap.paragraphs.map(function (p) { return p.alignText; })));
}

function receipt_(ctx) {
  return { tabId: ctx.tabId, runId: ctx.run ? ctx.run.id : null, proof: ctx.live.snapshot.proof };
}

function ownRanges_(live, id) {
  var group = live.groups[PREFIX_ + id];
  return group ? group.namedRanges : [];
}

function leftover_(ctx) {
  var run = ctx.run;
  var names = ctx.live ? Object.keys(ctx.live.groups) :
    ctx.tab.getNamedRanges().map(function (nr) { return nr.getName(); });
  var legacy = names.some(function (name) {
    return name === 'hyphenwise' || name === 'hyphenwise-probe' ||
      (name.indexOf(PREFIX_) === 0 && (!run || name !== PREFIX_ + run.id));
  });
  var count = run && ctx.live ? ownRanges_(ctx.live, run.id).length : 0;
  var text = ctx.live ? ctx.live.snapshot.paragraphs.map(function (p) { return p.text; }).join('') :
    ctx.tab.getBody().getText();
  var changed = !!(run && run.after && ctx.live && ctx.live.snapshot.proof !== run.after);
  return { ranges: count, probeRanges: 0, changed: changed, proof: ctx.live ? ctx.live.snapshot.proof : null, blocked: legacy || changed || !!(run &&
    (!ctx.live || run.version !== 2 || run.count !== count || ['pending', 'verified'].indexOf(run.stage) < 0)),
    stage: run ? run.stage : null,
    guard: run ? { runId: run.id, proof: run.after || null, tabId: ctx.tabId } : null,
    softHyphens: (text.match(/\u00AD/g) || []).length };
}

function countLeftovers() { return withDoc_(false, leftover_); }

// Erst nach vollständig entfernter Trennung darf jemand die Zuordnung der
// geöffneten Kopie aufheben. Das ist keine Drive-Löschung und benötigt keine
// vom Client gesendete Datei-ID. Die Dokument- und die Nutzersperre schützen
// sowohl vor neuem Setzen als auch vor einem parallelen Kopierauftrag.
function forgetWorkingCopy(request) {
  return withDoc_(true, function (ctx) {
    check_(request && request.confirm === true && request.proof === ctx.live.snapshot.proof, 'CHANGED');
    check_(!ctx.run && !leftover_(ctx).blocked, 'CONFLICT');
    var id = ctx.doc.getId(), key = COPY_KEY_ + ctx.key;
    check_(writableCopy_(id), 'COPY');
    var receipt = readWork_(key), sourceKey = SOURCE_KEY_ + receipt.source;
    var job = readWork_(sourceKey);
    check_(!job || job.source === receipt.source, 'CONFLICT');
    var latest = job && job.copy === id;
    check_(!latest || (job.phase === 'ready' && job.ticket === receipt.ticket), 'CONFLICT');
    var props = PropertiesService.getUserProperties();
    if (latest) {
      props.deleteProperty(sourceKey);
      check_(props.getProperty(sourceKey) === null, 'CONFLICT');
    }
    props.deleteProperty(key);
    check_(props.getProperty(key) === null, 'CONFLICT');
    return { forgotten: true };
  });
}

// Bei alten Belegen fehlt die Aussage über den letzten Schreibvorgang. Sie
// bleiben gesperrt, bis eine vollständige Rücknahme die Kopie bestätigt hat.
function markClean_(ctx, clean) {
  var key = COPY_KEY_ + ctx.key, record = readWork_(key);
  check_(record && record.target === ctx.key, 'COPY');
  record.clean = clean;
  record.version = Utilities.getUuid();
  writeWork_(key, record);
}

// Nur der Server wählt die Einträge. Keine Dateiliste, Dateinamen oder IDs
// gelangen in die Oberfläche. Fehlendes Drive-Recht ist kein Löschbeweis.
function cleanupPlan_(props) {
  var active = hash_(DocumentApp.getActiveDocument().getId());
  check_(WORKSPACE_RELEASE_ || TEST_SOURCES_.indexOf(active) !== -1 ||
    writableCopy_(DocumentApp.getActiveDocument().getId()), 'CONTEXT');
  var all = props.getProperties(), groups = [], protectedCount = 0;
  function id(value) { return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value); }
  function authorized(value) {
    return id(value) && (WORKSPACE_RELEASE_ || TEST_SOURCES_.indexOf(value) !== -1);
  }
  function uuid(value) {
    return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
  }
  function file(value) { return typeof value === 'string' && /^[a-zA-Z0-9_-]{20,128}$/.test(value); }
  function parse(key) {
    try { return JSON.parse(all[key]) || {}; } catch (e) { return {}; }
  }
  Object.keys(all).sort().forEach(function (key) {
    if (key.indexOf(COPY_KEY_) === 0) {
      var record = parse(key), target = key.slice(COPY_KEY_.length);
      if (record.clean !== true || target === active || record.target !== target ||
          !id(target) || !authorized(record.source) || record.source === target ||
          TEST_SOURCES_.indexOf(target) !== -1 || !uuid(record.ticket)) { protectedCount++; return; }
      var source = SOURCE_KEY_ + record.source, job = parse(source);
      var current = file(job.copy) && hash_(job.copy) === target;
      if (source in all && (job.source !== record.source || !uuid(job.ticket) ||
          ['ready','creating','rejected'].indexOf(job.phase) < 0 ||
          (job.phase === 'ready' || job.copy !== undefined) && !file(job.copy) ||
          (current && (job.phase !== 'ready' || job.ticket !== record.ticket)) ||
          (!current && job.ticket === record.ticket))) { protectedCount++; return; }
      // Bei Abbruch zuerst den Verweis entfernen. Ein verbliebener sauberer
      // Beleg kann beim nächsten Durchlauf noch sicher entfernt werden.
      groups.push(current ? [source, key] : [key]);
    } else if (key.indexOf(SOURCE_KEY_) === 0) {
      var abandoned = parse(key);
      if (!authorized(abandoned.source) || key !== SOURCE_KEY_ + abandoned.source ||
          !uuid(abandoned.ticket) || (abandoned.phase !== 'rejected' && abandoned.phase !== 'ready')) {
        protectedCount++; return;
      }
      if (abandoned.phase === 'rejected' && abandoned.copy === undefined) { groups.push([key]); return; }
      if (!file(abandoned.copy)) { protectedCount++; return; }
      var copy = hash_(abandoned.copy);
      if ((COPY_KEY_ + copy) in all) return;
      if (copy === active || copy === abandoned.source || TEST_SOURCES_.indexOf(copy) !== -1) protectedCount++;
      else groups.push([key]);
    }
  });
  var batch = groups.slice(0, 25);
  var guard = {};
  function remember(key) { guard[key] = key in all ? all[key] : null; }
  batch.forEach(function (keys) {
    keys.forEach(function (key) {
      remember(key);
      var r = parse(key);
      if (key.indexOf(COPY_KEY_) === 0) remember(SOURCE_KEY_ + r.source);
      else if (file(r.copy)) remember(COPY_KEY_ + hash_(r.copy));
    });
  });
  var proof = hash_(JSON.stringify([active, groups.length, protectedCount, batch, guard]));
  return { batch: batch, guard: guard, summary: { proof: proof, count: batch.length, total: groups.length, kept: protectedCount } };
}

function manageCopyRecords(request) {
  check_(WORKSPACE_RELEASE_ || TEST_SOURCES_.length, 'CONTEXT');
  var lock = LockService.getUserLock();
  check_(lock.tryLock(3000), 'BUSY');
  try {
    var props = PropertiesService.getUserProperties(), plan = cleanupPlan_(props);
    if (!request) return plan.summary;
    check_(request.confirm === true && request.proof === plan.summary.proof &&
      request.count === plan.summary.count && plan.batch.length, 'CHANGED');
    Object.keys(plan.guard).forEach(function (key) {
      check_(props.getProperty(key) === plan.guard[key], 'CHANGED');
    });
    plan.batch.forEach(function (keys) {
      keys.forEach(function (key) {
        props.deleteProperty(key);
        check_(props.getProperty(key) === null, 'CONFLICT');
      });
    });
    return { removed: plan.batch.length };
  } finally { lock.releaseLock(); }
}

// Nur lückenlos auf UTF-16-Text abbildbare Absätze können Ziele sein.
function startAt_(live, key) {
  var p = live.snapshot.paragraphs[key], block = live.blocks[key];
  check_(p && !p.skip && p.text === p.alignText && Number.isInteger(block.startIndex), 'PLAN');
  var offset = block.startIndex;
  block.paragraph.elements.forEach(function (el) {
    check_(el.textRun && el.startIndex === offset && el.endIndex === offset + el.textRun.content.length, 'PLAN');
    offset = el.endIndex;
  });
  check_(offset === block.endIndex && offset === block.startIndex + p.text.length + 1, 'PLAN');
  return block.startIndex;
}

function marksHash_(hits) {
  return hash_(JSON.stringify(hits.map(function (h) { return [h.id, h.index]; })));
}

// IDs, Segmente und Zeichen müssen auch nach einer Teilrücknahme exakt stimmen.
function inspectMarks_(live, run) {
  var seen = new Set(), keys = new Set(), tabId = live.snapshot.tabId;
  var hits = ownRanges_(live, run.id).map(function (nr) {
    var range = nr.ranges && nr.ranges[0], id = nr.namedRangeId;
    check_(nr.name === PREFIX_ + run.id && typeof id === 'string' && id && !seen.has(id) &&
      range && nr.ranges.length === 1 && !range.segmentId && (!range.tabId || range.tabId === tabId) &&
      Number.isInteger(range.startIndex) && range.endIndex === range.startIndex + 1, 'MARKS');
    seen.add(id);
    return { id: id, index: range.startIndex };
  }).sort(function (a, b) { return a.index - b.index; });
  var key = 0, previous = -1;
  hits.forEach(function (hit) {
    while (key + 1 < live.startIndex.length && live.startIndex[key + 1] <= hit.index) key++;
    if (!keys.has(key)) { startAt_(live, key); keys.add(key); }
    hit.key = key;
    hit.at = hit.index - live.startIndex[key];
    check_(hit.index > previous && live.snapshot.paragraphs[key].text[hit.at] === '-', 'MARKS');
    previous = hit.index;
  });
  return hits;
}

function checkRun_(ctx, guard) {
  var run = ctx.run;
  check_(ctx.live && run && guard && guard.tabId === ctx.tabId && guard.runId === run.id, 'CONFLICT');
  check_(run.version === 2 && (run.stage === 'pending' || run.stage === 'verified'), 'INTERRUPTED');
  check_(ctx.live.snapshot.proof === run.after && guard.proof === run.after, 'CHANGED');
  var hits = inspectMarks_(ctx.live, run);
  check_(!leftover_(ctx).blocked && run.count === hits.length && run.marks === marksHash_(hits), 'MARKS');
  return hits;
}

// Genau ein atomarer Aufruf pro Schritt. Kein Retry und kein Zusammenführen
// mit fremden Änderungen. Nur Google kann die Revision am Schreibpunkt prüfen.
function commitBatch_(ctx, requests, run, stage) {
  var id = ctx.doc.getId(), input = ctx.live.revision;
  check_(ctx.allowed && run.doc === ctx.key && input && requests.length, 'CONTEXT');
  // Drive-Freigaben können sich ohne Änderung der Docs-Revision ändern.
  // Vor dem Journal prüfen, damit bei Entzug kein Scheineintrag zurückbleibt.
  check_(writableCopy_(id), 'COPY');
  var prior = ctx.run && JSON.parse(JSON.stringify(ctx.run));
  if (stage === 'writing') markClean_(ctx, false);
  save_(ctx, run, stage);
  // Das Journal benötigt eigene Dienstaufrufe. Unmittelbar vor dem
  // Docs-Aufruf auch einen inzwischen erfolgten Rechtewechsel abfangen.
  try {
    check_(writableCopy_(id), 'COPY');
  } catch (access) {
    save_(ctx, prior, prior && prior.stage);
    if (stage === 'writing') markClean_(ctx, true);
    throw new Error('HW_COPY');
  }
  var result;
  try {
    result = Docs.Documents.batchUpdate({
      requests: requests, writeControl: { requiredRevisionId: input }
    }, id);
  } catch (e) {
    // Bei einer veralteten Revision hat Google den gesamten Auftrag abgelehnt.
    // Nur einen nachweislich nicht begonnenen Setzlauf wieder zur Vorprüfung freigeben.
    var current = readLive_(ctx);
    if (current.revision !== input && /revision/i.test(String(e.message))) {
      // Ein Fehlertext allein beweist keine Ablehnung. Auch ohne erhaltene
      // Markierungen darf kein zwischenzeitlich eingefügter Strich übersehen werden.
      var rejected = /^(?:Revision mismatch|.*required revision id.*(?:does not match|not the latest).*)$/i.test(String(e.message));
      var unchanged = rejected && current.snapshot.paragraphs.length === ctx.live.snapshot.paragraphs.length &&
        current.snapshot.paragraphs.every(function (paragraph, index) {
          var old = ctx.live.snapshot.paragraphs[index].text;
          if (old === paragraph.text) return true;
          return old.indexOf('-') === -1 && paragraph.text.indexOf('-') === -1;
        });
      if (stage === 'writing' && unchanged && !ownRanges_(current, run.id).length) {
        save_(ctx, null);
        markClean_(ctx, true);
      }
      throw new Error('HW_CHANGED');
    }
    throw new Error('HW_INTERRUPTED');
  }
  var revision = result.writeControl && result.writeControl.requiredRevisionId;
  check_(result.documentId === id && revision && revision !== input &&
    result.replies && result.replies.length === requests.length, 'INTERRUPTED');
  ctx.live = readLive_(ctx);
  check_(ctx.live.revision === revision, 'CHANGED');
  return result.replies;
}

function rangeAt_(tabId, index) {
  return { tabId: tabId, startIndex: index, endIndex: index + 1 };
}

function finishBatch_(ctx, run, expected, textHash) {
  check_(plainHash_(ctx.live.snapshot) === textHash, 'CHANGED');
  var hits = inspectMarks_(ctx.live, run);
  check_(hits.length === expected.length && marksHash_(hits) === marksHash_(expected), 'MARKS');
  if (hits.length) {
    run.count = hits.length;
    run.after = ctx.live.snapshot.proof;
    run.marks = marksHash_(hits);
    save_(ctx, run, 'pending');
  } else {
    check_(ctx.live.layout === run.before, 'CHANGED');
    save_(ctx, null);
    markClean_(ctx, true);
  }
  return receipt_(ctx);
}

function applyHyphens(edits, guard) {
  var t0 = Date.now();
  return withDoc_(true, function (ctx) {
    var snap = ctx.live.snapshot;
    check_(guard && guard.confirm === true && guard.tabId === ctx.tabId, 'COPY');
    check_(!ctx.run && !leftover_(ctx).blocked, 'CONFLICT');
    check_(guard.proof === snap.proof, 'CHANGED');
    check_(Array.isArray(edits) && edits.length > 0, 'PLAN');
    var run = { version: 2, id: Utilities.getUuid(), doc: ctx.key, tab: ctx.tabId,
      before: ctx.live.layout, plain: plainHash_(snap) };
    var points = [], ids = {}, seen = new Set();
    edits.forEach(function (edit) {
      var key = edit.key, p = snap.paragraphs[key], offsets = edit.offsets;
      check_(Number.isInteger(key) && p && !seen.has(key) && p.text === edit.expect &&
        Array.isArray(offsets) && offsets.length > 0, 'PLAN');
      var base = startAt_(ctx.live, key), last = 0, text = '';
      seen.add(key);
      ids[key] = [];
      offsets.forEach(function (o) {
        check_(Number.isInteger(o) && o > last && o < p.text.length, 'PLAN');
        // Vor einem kombinierenden Zeichen nie trennen. Links darf auch
        // ein zerlegter lateinischer Buchstabe stehen (z. B. u + Trema).
        var left = p.text[o-1];
        if (/\p{M}/u.test(left)) left = p.text.slice(Math.max(0, o-2), o).normalize('NFC');
        check_(/^\p{L}$/u.test(left) && /^\p{L}$/u.test(p.text[o]), 'PLAN');
        points.push({ key: key, index: base + o });
        text += p.text.slice(last, o) + '-';
        last = o;
      });
      p.alignText = text + p.text.slice(last);
    });
    check_(points.length <= 2000, 'LIMIT');
    points.sort(function (a, b) { return a.index - b.index; });
    // Zuerst rückwärts einfügen, dann auf dem endgültigen Text markieren.
    var requests = points.slice().reverse().map(function (p) {
      return { insertText: { location: { tabId: ctx.tabId, index: p.index }, text: '-' } };
    });
    points.forEach(function (point, i) {
      point.index += i;
      requests.push({ createNamedRange: { name: PREFIX_ + run.id, range: rangeAt_(ctx.tabId, point.index) } });
    });
    var replies = commitBatch_(ctx, requests, run, 'writing');
    points.forEach(function (point, i) {
      var created = replies[points.length + i].createNamedRange;
      check_(created && created.namedRangeId, 'MARKS');
      point.id = created.namedRangeId;
      ids[point.key].push(point.id);
    });
    var receipt = finishBatch_(ctx, run, points, plainHash_(snap));
    return { applied: points.length, skipped: [], failed: [], ids: ids, guard: receipt,
      requests: requests.length, ms: Date.now() - t0 };
  });
}

function confirmRun(guard, count) {
  return withDoc_(true, function (ctx) {
    var hits = checkRun_(ctx, guard);
    check_(hits.length === count && count > 0, 'MARKS');
    check_(writableCopy_(ctx.doc.getId()), 'COPY');
    save_(ctx, ctx.run, 'verified');
    return { verified: count, status: leftover_(ctx) };
  });
}

function removeHyphens(ids, guard) {
  var t0 = Date.now();
  return withDoc_(true, function (ctx) {
    var run = ctx.run, before = ctx.live.snapshot;
    var hits = checkRun_(ctx, guard), full = ids === null;
    check_(full || (run.stage === 'pending' && Array.isArray(ids) && ids.length > 0), 'PLAN');
    var wanted = full ? null : new Set(ids), remove = [], keep = [];
    hits.forEach(function (h) {
      if (full || wanted.has(h.id)) remove.push(h);
      else keep.push({ id: h.id, index: h.index - remove.length });
    });
    check_(remove.length && (full || (remove.length === wanted.size && remove.length === ids.length)), 'MARKS');
    var requests = [];
    remove.reverse().forEach(function (hit) {
      var p = before.paragraphs[hit.key];
      p.alignText = p.alignText.slice(0, hit.at) + p.alignText.slice(hit.at + 1);
      requests.push({ deleteNamedRange: { namedRangeId: hit.id, tabsCriteria: { tabIds: [ctx.tabId] } } });
      requests.push({ deleteContentRange: { range: rangeAt_(ctx.tabId, hit.index) } });
    });
    var expected = plainHash_(before);
    if (!keep.length) check_(expected === run.plain, 'CHANGED');
    commitBatch_(ctx, requests, run, 'removing');
    var receipt = finishBatch_(ctx, run, keep, expected);
    return { removed: remove.length, notHyphen: 0, restored: !keep.length,
      guard: receipt, requests: requests.length, ms: Date.now() - t0 };
  });
}
