// Erprobung über REST: Anfragen für "Entfernen" aller gesetzten Striche (aus dem Plan).
// Aufruf: node rest/remove.js <plan.json>
"use strict";
const fs = require("node:fs");
const plan = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const orig = plan.results.filter((r) => r.hyphens).flatMap((r) => r.hyphens.map((h) => r.startIndex + h)).sort((a, b) => a - b);
const now = orig.map((x, i) => x + i); // i Striche stehen davor
now.sort((a, b) => b - a);
process.stdout.write(JSON.stringify(now.map((i) => ({ deleteContentRange: { range: { startIndex: i, endIndex: i + 1 } } }))));
