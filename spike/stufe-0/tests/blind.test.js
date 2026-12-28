"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const { form,read,compare }=require("../audit/language/blind.js");
const rows=["Frühling","Kiesel","Schule","Felsen","Dresden","Musiker"].map((w,i)=>
  [w,i===4?"place":"control",3,"0001_____. "+(i===4?"Stadt ":""),[2,3]]);
const de="de-DE";
function filled(who){
  return form(rows,de,who).replaceAll(/\t(Frühling|Kiesel|Schule|Felsen|Dresden|Musiker)\t\t\t\t/g,
    (_,word)=>"\t"+word+"\t"+({
      Frühling:"split\tFrüh-ling\t\t",
      Kiesel:"split\tKie-sel\tKie-sel\t",
      Schule:who==="A"?"split\tSchu-le\t\t":"keep\t\t\t",
      Felsen:"unsure\t\t\t",
      Dresden:"keep\t\t\t",
      Musiker:who==="A"?"split\tMu-si-ker\tMu-siker\t":"split\tMu-siker\tMu-siker\t",
    })[word]);
}

test("Zwei Blindbögen bewahren den Wortkontext ohne Gruppennamen, Vorschläge oder Sollstellen",()=>{
  const a=form(rows,de,"A"), b=form(rows,de,"B");
  assert.notEqual(a,b);
  assert.deepEqual(a.trimEnd().split("\r\n").map(l=>l.split("\t")[0]).sort(),
    b.trimEnd().split("\r\n").map(l=>l.split("\t")[0]).sort());
  assert.match(a,/\tStadt\tDresden\t/);
  assert.doesNotMatch(a,/control|place|0001|Früh-ling/);
  assert.throws(()=>read(rows,de,a),/INCOMPLETE/);
  assert.throws(()=>form([["=formula",null,null,""]],de,"A"),/DATA/);
});
test("Übereinstimmung ordnet nach ID zu und lässt ungeklärte Fälle in der Nachprüfung",()=>{
  const summary=compare(rows,de,filled("A").normalize("NFD"),filled("B"));
  assert.equal(summary.verdictAgreements,5);
  assert.equal(summary.uncertain,1);
  assert.equal(summary.bothSplit,3);
  assert.equal(summary.sameAllowed,2);
  assert.equal(summary.samePreferred,2);
  assert.equal(summary.confirmed,3);
  assert.equal(summary.review.length,3);
  assert.ok(Math.abs(summary.kappa-(30-15)/(36-15))<1e-12);
  assert.equal(JSON.stringify(summary).includes("Dresden"),false);
});
test("Unvollständige, doppelte, veränderte oder widersprüchliche Einträge werden abgewiesen",()=>{
  const a=filled("A"),lines=a.split("\r\n");
  for(const broken of [a.replace("Stadt","Firma"),a.replace("de-DE","en-GB"),a.replace("Kie-sel","Ki-sel"),
    a.replace("Früh-ling","Früh--ling"),a.replace("Mu-siker","Mus-iker"),a.replace("unsure","split"),
    a.replace("Frühling","Fraglich"),a.replace(lines[2],lines[1]),a.replace(lines[1]+"\r\n","")])
    assert.throws(()=>read(rows,de,broken));
});
test("Bei nur einer benutzten Klasse gibt es keinen definierten Kappa-Wert",()=>{
  const all=who=>form(rows,de,who).replaceAll("\t\t\t\t\r\n","\tkeep\t\t\t\r\n");
  const result=compare(rows,de,all("A"),all("B"));
  assert.equal(result.kappa,null);
  assert.equal(result.confirmed,rows.length);
});
