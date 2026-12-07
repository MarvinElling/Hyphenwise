// Testdokument für die Erprobung über die REST-Schnittstelle (nur synthetischer Text).
// Liefert Absätze mit Stil und die Anfragen, die das Dokument aufbauen.
"use strict";

const P = [
  { style: "HEADING_1", text: "Silbentrennung im Praxistest" },
  { align: "JUSTIFIED", text: "Die Kreisverwaltung hat im vergangenen Haushaltsjahr ihre Beschaffungsrichtlinien grundlegend überarbeitet. Ausschlaggebend waren Rückmeldungen aus den Fachabteilungen, die eine Vereinfachung der Vergabeverfahren und eine nachvollziehbarere Dokumentation verlangt hatten. Die neue Verwaltungsvorschrift unterscheidet nun zwischen Rahmenvereinbarungen, Direktaufträgen und förmlichen Ausschreibungen und legt für jede Verfahrensart verbindliche Bearbeitungsfristen fest." },
  { align: "JUSTIFIED", text: "Besondere Aufmerksamkeit galt der Wasserversorgung in den ländlichen Gemeinden. Die Trinkwasseraufbereitungsanlagen mehrerer Zweckverbände stammen aus den Siebzigerjahren und entsprechen nicht mehr den heutigen Anforderungen an Betriebssicherheit und Energieeffizienz. Ein Sanierungskonzept sieht vor, die Hochbehälter schrittweise zu modernisieren, die Versorgungsleitungen abschnittsweise zu erneuern und die Fernüberwachung der Pumpstationen zu vereinheitlichen." },
  { align: "JUSTIFIED", text: "Im Bereich des Denkmalschutzes wurden die Genehmigungsverfahren digitalisiert. Bauherrinnen und Bauherren reichen ihre Unterlagen inzwischen elektronisch ein, und die Untere Denkmalschutzbehörde stimmt sich mit dem Landesamt über eine gemeinsame Bearbeitungsplattform ab. Die durchschnittliche Verfahrensdauer verkürzte sich dadurch deutlich, ohne dass die fachliche Gründlichkeit der Stellungnahmen darunter gelitten hätte." },
  { align: "START", font: "Times New Roman", size: 12, text: "Die Energieversorgungsunternehmen der Region stehen vor erheblichen Investitionsentscheidungen. Netzbetreiber müssen Verteilnetze für eine wachsende Zahl von Wärmepumpen, Ladepunkten und Photovoltaikanlagen ertüchtigen. Gleichzeitig verlangen Aufsichtsbehörden belastbare Versorgungssicherheitsnachweise und eine transparente Kostenkalkulation gegenüber den Netzentgeltzahlern." },
  { align: "JUSTIFIED", firstLine: 24, text: "Der Arbeitsschutzausschuss befasste sich in drei Sitzungen mit der Gefährdungsbeurteilung für Bildschirmarbeitsplätze. Die Beschäftigtenvertretung regte an, die Unterweisungsunterlagen verständlicher zu gestalten und regelmäßige Arbeitsplatzbegehungen einzuführen. Die Dienststellenleitung sagte zu, die Empfehlungen bis zum Jahresende umzusetzen und über den Umsetzungsstand zu berichten." },
  { align: "JUSTIFIED", boldRange: ["Qualitäts", "sicherungs"], text: "Die Lebensmittelüberwachung stellte ihr Qualitätssicherungsmanagement auf eine neue Grundlage. Probenahmepläne werden nun risikoorientiert erstellt, Untersuchungsergebnisse fließen unmittelbar in die Betriebsbewertung ein, und Beanstandungsquoten werden quartalsweise ausgewertet. Die Kontrolleurinnen und Kontrolleure erhalten dafür mobile Erfassungsgeräte mit vorstrukturierten Prüfprotokollen." },
  { bullet: true, align: "START", text: "Überprüfung der Feuerwehrbedarfsplanung unter Berücksichtigung veränderter Hilfsfristen und Einsatzschwerpunkte" },
  { bullet: true, align: "START", text: "Fortschreibung des Nahverkehrsplans mit verbesserten Taktverdichtungen in den Hauptverkehrszeiten" },
  { bullet: true, align: "START", text: "Modernisierung der Schulgebäude einschließlich barrierefreier Zugänge und energetischer Gebäudesanierung" },
  { align: "JUSTIFIED", text: "Die Verkehrsplanung legte einen Entwurf für die Umgestaltung der Ortsdurchfahrten vor. Vorgesehen sind Geschwindigkeitsbeschränkungen vor Schulen und Kindertagesstätten, verbreiterte Gehwege, sichere Radverkehrsanlagen sowie zusätzliche Querungshilfen. Die Anwohnerinnen und Anwohner können ihre Anregungen im Rahmen der Öffentlichkeitsbeteiligung schriftlich oder in Bürgerversammlungen einbringen." },
  { align: "JUSTIFIED", text: "Für die Bildungsberichterstattung wurden erstmals Schuleingangsuntersuchungen, Übergangsquoten und Ausbildungsplatzangebote gemeinsam ausgewertet. Die Auswertung zeigt erhebliche Unterschiede zwischen den Sozialräumen. Die Kommission empfiehlt deshalb, Förderprogramme gezielter auszurichten, Sprachstandserhebungen früher anzusetzen und die Zusammenarbeit zwischen Jugendhilfe und Schulsozialarbeit zu verstetigen." },
  { align: "JUSTIFIED", text: "Die Haushaltskonsolidierung bleibt eine Daueraufgabe. Steigende Personalaufwendungen, höhere Sozialtransferleistungen und gestiegene Baukosten belasten den Ergebnishaushalt. Die Kämmerei schlägt vor, freiwillige Leistungen zu überprüfen, Gebührenkalkulationen zu aktualisieren und Investitionsmaßnahmen stärker zu priorisieren. Über die Einzelheiten entscheidet der Kreistag in seiner Haushaltssitzung." },
  { align: "JUSTIFIED", text: "Abschließend würdigte der Landrat das Engagement der ehrenamtlich Tätigen in Katastrophenschutz, Rettungsdienst und Nachbarschaftshilfe. Ohne ihre Einsatzbereitschaft wären die Hochwasserschutzmaßnahmen des vergangenen Frühjahrs nicht in dieser Geschwindigkeit möglich gewesen. Die Verwaltung wird die Ehrenamtsförderung deshalb ausbauen und Aufwandsentschädigungen vereinfachen." },
  { align: "JUSTIFIED", text: "Die Abfallwirtschaftsbetriebe berichteten über die Einführung der getrennten Bioabfallsammlung in allen Gemeinden. Die Sammelmengen liegen über den Erwartungen, die Fehlwurfquote sinkt langsam. Für die Verwertung im Kompostwerk wurde ein langfristiger Entsorgungsvertrag geschlossen, der Preisgleitklauseln und Qualitätsanforderungen an den erzeugten Kompost enthält." },
  { align: "JUSTIFIED", text: "Die Gesundheitsämter stellten ihre Meldewege auf eine gemeinsame Plattform um. Infektionsschutzrechtliche Meldungen von Laboratorien und Arztpraxen gehen nun elektronisch ein und werden automatisch der zuständigen Behörde zugeordnet. Die Mitarbeiterinnen und Mitarbeiter wurden in mehreren Schulungsveranstaltungen auf die Umstellung vorbereitet." },
  { align: "JUSTIFIED", footnoteAfter: "Umstellung", text: "Zum Schluss wurde die Digitalisierungsstrategie fortgeschrieben. Schwerpunkte sind die medienbruchfreie Antragsbearbeitung, die Einführung elektronischer Akten in allen Fachbereichen und die Qualifizierung der Beschäftigten. Die Umstellung soll bis zum Ende der Wahlperiode abgeschlossen sein." },
];

const TABLE = [
  ["Zuständigkeitsbereich", "Verantwortlichkeiten und Ansprechpersonen für Genehmigungsverfahren"],
  ["Bearbeitungszeitraum", "Durchschnittliche Verfahrensdauer einschließlich Nachforderungen"],
];
const HEADER = "Hyphenwise Stufe 0 – Testdokument (Claude, kann gelöscht werden)";
const FOOTNOTE = "Die Umstellungsplanung wird jährlich im Digitalisierungsausschuss überprüft.";

function u16(s) { return s.length; }

function build() {
  const paragraphs = [];
  let index = 1;
  for (let i = 0; i < P.length; i++) {
    paragraphs.push(Object.assign({ id: "b" + i, startIndex: index }, P[i]));
    index += u16(P[i].text) + 1;
  }
  const requests = [{ insertText: { location: { index: 1 }, text: P.map((p) => p.text).join("\n") } }];
  for (const p of paragraphs) {
    const range = { startIndex: p.startIndex, endIndex: p.startIndex + u16(p.text) + 1 };
    const ps = { namedStyleType: p.style || "NORMAL_TEXT" };
    const fields = ["namedStyleType"];
    if (p.align) { ps.alignment = p.align; fields.push("alignment"); }
    if (p.firstLine) { ps.indentFirstLine = { magnitude: p.firstLine, unit: "PT" }; fields.push("indentFirstLine"); }
    requests.push({ updateParagraphStyle: { range, paragraphStyle: ps, fields: fields.join(",") } });
    if (p.font || p.size) {
      const ts = {}; const tf = [];
      if (p.font) { ts.weightedFontFamily = { fontFamily: p.font, weight: 400 }; tf.push("weightedFontFamily"); }
      if (p.size) { ts.fontSize = { magnitude: p.size, unit: "PT" }; tf.push("fontSize"); }
      requests.push({ updateTextStyle: { range: { startIndex: range.startIndex, endIndex: range.endIndex - 1 }, textStyle: ts, fields: tf.join(",") } });
    }
    if (p.boldRange) {
      const at = p.text.indexOf(p.boldRange.join("")) + p.boldRange[0].length;
      requests.push({ updateTextStyle: { range: { startIndex: p.startIndex + at, endIndex: p.startIndex + at + p.boldRange[1].length }, textStyle: { bold: true }, fields: "bold" } });
    }
  }
  const bullets = paragraphs.filter((p) => p.bullet);
  requests.push({ createParagraphBullets: { range: { startIndex: bullets[0].startIndex, endIndex: bullets[bullets.length - 1].startIndex + u16(bullets[bullets.length - 1].text) }, bulletPreset: "BULLET_DISC_CIRCLE_SQUARE" } });
  const fnPara = paragraphs.find((p) => p.footnoteAfter);
  const footnoteIndex = fnPara.startIndex + fnPara.text.indexOf(fnPara.footnoteAfter) + fnPara.footnoteAfter.length;
  return { paragraphs, requests, footnoteIndex, bodyEnd: index, TABLE, HEADER, FOOTNOTE };
}

module.exports = { build };
if (require.main === module) {
  const b = build();
  const fs = require("node:fs");
  const out = process.argv[2];
  fs.writeFileSync(out + "/batch1.json", JSON.stringify(b.requests));
  fs.writeFileSync(out + "/spec.json", JSON.stringify(b, null, 1));
  console.log(JSON.stringify({ paragraphs: b.paragraphs.length, bodyEnd: b.bodyEnd, footnoteIndex: b.footnoteIndex, requests: b.requests.length, bytes: JSON.stringify(b.requests).length }));
}
