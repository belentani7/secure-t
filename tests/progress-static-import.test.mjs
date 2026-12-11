import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../campus/progreso.html", import.meta.url), "utf8");
const curriculum = html.match(/const CURSOS = (.*);/)[1];
const normalize = html.slice(html.indexOf("function normalize(value)"), html.indexOf("function parseState(raw)"));
const parser = html.slice(html.indexOf("const MAX_IMPORT_BYTES"), html.indexOf("let estado ="));
const context = vm.createContext({ TextEncoder });
vm.runInContext("const CURSOS = " + curriculum + "; const VALID_IDS = new Set(CURSOS.flatMap(c => c.items.map(it => c.slug + '/' + it))); " + normalize + parser, context);
const parse = raw => JSON.parse(JSON.stringify(vm.runInContext("parseImportedProgress(" + JSON.stringify(raw) + ")", context)));

test("standalone campus imports React maps and legacy v1 backups identically", () => {
  const state = {"ciber-defensiva/semana-01": true};
  assert.deepEqual(parse(JSON.stringify(state)), state);
  assert.deepEqual(parse(JSON.stringify({version:1,token:"anon-old-token",estado:state})), state);
  assert.deepEqual(parse("{}"), {});
});
test("standalone campus rejects invalid, unknown, oversized and future versions", () => {
  for (const raw of ["null","[]","{",'{"__proto__":true}','{"unknown":true}','{"version":2,"estado":{}}'," ".repeat(262145)]) {
    assert.throws(() => parse(raw));
  }
});
