"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const api = require("../src/analysis.js");

const root = path.resolve(__dirname, "../../..");
let dir;
const read = file => fs.readFileSync(path.join(dir, file), "utf8");

test.before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "hyphenwise-site-"));
  execFileSync("python3", ["-B", "site/build.py", dir], { cwd: root });
});
test.after(() => {
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

test("Öffentliche Wort-API liefert UTF-16-Positionen in der unveränderten Eingabe", () => {
  assert.equal(api.version, 1);
  assert.ok(Object.isFrozen(api) && Object.isFrozen(api.locales));
  assert.deepEqual(api.locales, ["de-DE", "en-US", "en-GB"]);
  for (const [word, boundary] of [["Müllwerk", 4], ["Mu\u0308llwerk", 5], ["Schifffahrt", 6]]) {
    const r = api.analyseWord(word, "de-DE");
    assert.equal(r.word, word);
    assert.equal(r.locale, "de-DE");
    assert.equal(r.boundary, boundary);
    assert.ok(r.breaks.includes(boundary));
    for (const p of r.breaks) assert.doesNotMatch(word[p], /\p{M}/u);
  }
  const us = api.analyseWord("universities", "en-US");
  assert.deepEqual(us.breaks, [3, 6, 8]);
  us.breaks.length = 0;
  assert.deepEqual(api.analyseWord("universities", "en-US").breaks, [3, 6, 8]);
  assert.deepEqual(api.analyseWord("universities", "en-GB").breaks, [3, 6, 9]);
});

test("Persönlicher Schutz, eingebaute Ausschlüsse und mögliche Namen sind unterscheidbar", () => {
  const software = api.analyseWord("Software", "de-DE");
  assert.equal(software.builtInExclusion, true);
  assert.equal(software.protectedByList, false);
  const both = api.analyseWord("Software", "de-DE", "SOFTWARE");
  assert.equal(both.builtInExclusion, true);
  assert.equal(both.protectedByList, true);
  const personal = api.analyseWord("Mu\u0308llwerk", "de-DE", "MÜLLWERK");
  assert.equal(personal.builtInExclusion, false);
  assert.equal(personal.protectedByList, true);
  const name = api.analyseWord("London", "en-GB");
  assert.equal(name.possibleName, true);
  assert.equal(name.protectedByList, false);
  for (const r of [software, both, personal, name]) {
    assert.deepEqual(r.breaks, []);
    assert.equal(r.boundary, null);
  }
  assert.equal(api.analyseWord("Müllwerk", "de-DE").protectedByList, false);
  assert.equal(api.analyseWord("Software", "en-US").builtInExclusion, false);
});

test("Wortprobe begrenzt Eingaben, akzeptiert nur einzelne Wortformen und freigegebene Sprachvarianten", () => {
  for (const word of [null, 123, "", "a b", "a-b", "a\u00adb", "\u0308a", "<script>", "a".repeat(129)]) {
    assert.throws(() => api.analyseWord(word, "de-DE"), /HW_WORD/);
  }
  assert.equal(api.analyseWord("a".repeat(128), "de-DE").word.length, 128);
  for (const tag of ["en", "en-UK", "__proto__", null]) {
    assert.throws(() => api.analyseWord("Test", tag), /HW_LANGUAGE/);
  }
  const many = Array.from({ length: 501 }, (_, i) => String.fromCharCode(0x4e00 + i)).join("\n");
  for (const list of [null, "a|b", "a".repeat(129), " ".repeat(65537), many]) {
    assert.throws(() => api.analyseWord("Test", "de-DE", list), /HW_WORDS/);
  }
});

test("Beide Fassungen der Website verlinken vorhandene Hilfen, Nutzungsbedingungen und Lizenzhinweise", () => {
  for (const lang of ["de", "en"]) {
    const suffix = lang === "en" ? "-en" : "";
    for (const name of ["index", "help", "terms", "privacy"]) {
      const file = name + suffix + ".html";
      const html = read(file);
      assert.ok(html.includes('<html lang="' + lang + '">'));
      assert.ok(html.includes('href="' + name + (suffix ? "" : "-en") + '.html"'));
      assert.ok(html.includes('href="notices.txt"'));
      assert.equal((html.match(/<h1\b/g) || []).length, 1);
      assert.match(html, /connect-src 'none'/);
      assert.match(html, /form-action 'none'/);
      assert.match(html, /script-src 'self'/);
      const base = "https://marvinelling.github.io/Hyphenwise/";
      const canonical = base + (file === "index.html" ? "" : file);
      const meta = [
        '<link rel="canonical" href="' + canonical + '">',
        '<link rel="alternate" hreflang="de" href="' + base + (name === "index" ? "" : name + ".html") + '">',
        '<link rel="alternate" hreflang="en" href="' + base + name + '-en.html">',
      ];
      let resources = html;
      for (const tag of meta) {
        assert.ok(resources.includes(tag), file + " " + tag);
        resources = resources.replace(tag,"");
      }
      assert.doesNotMatch(resources, /<(?:script|img|link)\b[^>]*(?:src|href)="(?:https?:)?\/\//i);
      assert.doesNotMatch(html, /Private test draft|Entwurf für die private Erprobung/);
      if (name === "privacy") {
        assert.match(html,/GitHub Pages/);
        assert.match(html, /IP-Adresse|IP address/);
      }
      for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        if (/^(?:https:\/\/|mailto:)/.test(url)) continue;
        if (url.startsWith("#")) assert.ok(html.includes('id="' + url.slice(1) + '"'), file);
        else {
          assert.ok(!url.startsWith("/") && !url.includes(".."), file);
          assert.ok(fs.statSync(path.join(dir, url)).isFile(), file + " " + url);
        }
      }
    }
  }
  for (const name of ["LICENSE", "THIRD_PARTY_NOTICES.md"]) {
    assert.ok(read("notices.txt").includes(fs.readFileSync(path.join(root, name), "utf8")));
  }
});

test("Website-Build lässt fremde Dateien unberührt und lehnt belegte Ordner ab", () => {
  const before = read("index.html");
  assert.throws(() => execFileSync("python3", ["-B", "site/build.py", dir], { cwd: root, stdio: "pipe" }),
    /empty website directory/);
  assert.equal(read("index.html"),before);
});

// Die gebauten Skripte ohne Node- oder Netzwerk-APIs in der Reihenfolge des
// generierten HTML verwenden. Der DOM-Ersatz unterstützt nur die Wortprobe.
function demo(lang, missing = false) {
  const html = read(lang === "de" ? "index.html" : "index-en.html");
  const fields = {};
  for (const match of html.matchAll(/<\w+\b[^>]*\bid="(\w+)"[^>]*>/g)) {
    const listeners = new Map();
    fields[match[1]] = {
      value: match[0].match(/\bvalue="([^"]*)"/)?.[1] || "",
      hidden: /\bhidden\b/.test(match[0]),
      textContent: "",
      addEventListener(name, fn) { listeners.set(name, fn); },
      fire(name, event) { return listeners.get(name)(event); },
      set innerHTML(_) { throw Error("HTML statt Text"); },
    };
  }
  fields.language.value = html.match(/<option value="([^"]+)" selected>/)[1];
  assert.ok(fields.demo.hidden && !fields.fallback.hidden);
  assert.match(html, /<label for="word">/);
  assert.match(html, /<label for="language">/);
  assert.match(html, /<input id="word"[^>]+spellcheck="false"[^>]+autocomplete="off"/);
  assert.match(html, /role="status" aria-live="polite"/);
  const context = vm.createContext({ document: {
    documentElement: { lang }, getElementById: id => fields[id],
  } });
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["words.js", "app.js"]);
  for (const file of scripts) if (!(missing && file === "words.js")) {
    vm.runInContext(read(file), context, { filename: file });
  }
  if (!missing) {
    const result = context.Hyphenwise.analyseWord("Mu\u0308llwerk", "de-DE");
    assert.deepEqual(JSON.parse(JSON.stringify(result)), api.analyseWord("Mu\u0308llwerk", "de-DE"));
  }
  return fields;
}

for (const lang of ["de", "en"]) {
  test(lang + " – lokale Wortprobe aktualisiert die richtige Variante, Eingaben bleiben beim Wechsel erhalten", () => {
    const ui = demo(lang);
    assert.ok(!ui.demo.hidden && ui.fallback.hidden);
    assert.equal(ui.language.value, lang === "de" ? "de-DE" : "en-US");
    assert.ok(ui.marked.textContent.includes("·"));
    const original = ui.word.value;
    ui.word.fire("input");
    assert.equal(ui.marked.textContent, "");
    ui.language.value = "en-GB";
    ui.language.fire("change");
    assert.equal(ui.word.value, original);
    ui.word.value = "universities";
    ui.word.fire("input");
    assert.equal(ui.note.textContent, "");
    for (const locale of ["en-US", "en-GB"]) {
      ui.language.value = locale;
      ui.language.fire("change");
      assert.equal(ui.marked.textContent, locale === "en-US" ? "uni·ver·si·ties" : "uni·ver·sit·ies");
    }
    ui.word.value = "effective";
    ui.demo.fire("submit", { preventDefault() {} });
    assert.equal(ui.marked.textContent,"ef-fective / effec-tive / effect-ive");
    assert.match(ui.note.textContent,lang==="de" ? /nur eine Stelle/ : /only one/);
    ui.word.value = "London";
    let prevented = false;
    ui.demo.fire("submit", { preventDefault() { prevented = true; } });
    assert.ok(prevented);
    assert.equal(ui.marked.textContent, "London");
    assert.match(ui.note.textContent, lang === "de" ? /Eigenname/ : /name/);
    ui.language.value = "de-DE";
    ui.word.value = "Müller";
    ui.demo.fire("submit", { preventDefault() {} });
    assert.equal(ui.marked.textContent,"Mül·ler");
    assert.match(ui.note.textContent,/Dr\./);
    ui.word.value = "Hyphenwise";
    ui.demo.fire("submit", { preventDefault() {} });
    assert.equal(ui.marked.textContent,"Hyphenwise");
    assert.match(ui.note.textContent, lang === "de" ? /Eigenname/ : /name/);
    ui.word.value = "<img src=x>";
    ui.demo.fire("submit", { preventDefault() {} });
    assert.equal(ui.marked.textContent, "");
    assert.match(ui.note.textContent, /128/);
  });

  test(lang + " – bei fehlendem Sprachskript bleibt die Eingabe gesperrt", () => {
    const ui = demo(lang, true);
    assert.ok(ui.demo.hidden && !ui.fallback.hidden);
    assert.match(ui.fallback.textContent, lang === "de" ? /Sprach/i : /language/i);
  });
}
