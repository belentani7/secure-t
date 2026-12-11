import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
const root = resolve("campus/itinerarios");
test("recovered five-year pathway has real linked materials and consistent hours", () => {
  const d=JSON.parse(readFileSync(resolve(root,"programa-5-anos.json"),"utf8"));
  assert.deepEqual(d.anios.map(y=>y.anio),[1,2,3,4,5]);
  const semesters=d.anios.flatMap(y=>y.semestres);
  assert.deepEqual(semesters.map(s=>s.semestre),[1,2,3,4,5,6,7,8,9,10]);
  const items=semesters.flatMap(s=>s.asignaturas);
  assert.equal(items.length,19);
  assert.equal(new Set(items.map(i=>i.slug)).size,items.length);
  assert.equal(items.reduce((sum,i)=>sum+i.horas,0),d.horas.total);
  const index=readFileSync(resolve(root,"programa.html"),"utf8");
  for(const item of items){
    const route=item.ruta??("programa/"+item.slug+".html");
    assert.ok(existsSync(resolve(root,route)),route);
    assert.ok(index.includes('href="'+route+'"'),route);
  }
  assert.ok(readFileSync(resolve(root,"index.html"),"utf8").includes('href="programa.html"'));
  assert.ok(readFileSync("client/src/pages/Campus.tsx","utf8").includes("campus/full/itinerarios/programa.html"));
});
