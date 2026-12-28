// Zwei Snapshots desselben Kontos aus einem kurzen Testfenster. Eine geänderte
// Revision ist ein Prüfhinweis, kein Beweis, wer die Datei bearbeitet hat.
"use strict";
const fs = require("node:fs");
const { isDeepStrictEqual: same } = require("node:util");

function verifyOriginal(before, after, copy) {
  if (!before.documentId || after.documentId !== before.documentId ||
      !copy.documentId || copy.documentId === before.documentId) throw Error("IDENTITY");
  if (!before.revisionId || after.revisionId !== before.revisionId) throw Error("REVISION");
  if (!Array.isArray(before.tabs) || !before.tabs.length || !same(before.tabs, after.tabs) ||
      !same(before.body, after.body) || before.title !== after.title ||
      before.suggestionsViewMode !== after.suggestionsViewMode) throw Error("CONTENT");
  if (before.modified_time !== after.modified_time) throw Error("MODIFIED");
  return { separateFile: true, sameRevision: true, sameContent: true, sameModifiedTime: before.modified_time ? true : null };
}

if (require.main === module) {
  try {
    const paths = process.argv.slice(2);
    if (paths.length !== 3) throw Error("ARGS");
    console.log(JSON.stringify(verifyOriginal(...paths.map(p => JSON.parse(fs.readFileSync(p, "utf8"))))));
  } catch (e) {
    const code = /^[A-Z_]{1,20}$/.test(e.message) ? e.message : "INPUT";
    console.error("Originalvergleich fehlgeschlagen (" + code + ")");
    process.exitCode = 1;
  }
}
module.exports = { verifyOriginal };
