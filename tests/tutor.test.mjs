import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.ts";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
const dir=mkdtempSync(join(tmpdir(),"secure-t-tutor-"));
const {server,db}=createApp({dbPath:":memory:",staticDir:join(dir,"missing")});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const base="http://127.0.0.1:"+server.address().port;
const before=process.env.SECURE_T_TUTOR_ENABLE_OLLAMA;
process.env.SECURE_T_TUTOR_ENABLE_OLLAMA="0";
async function request(body,headers={}){
  const res=await fetch(base+"/api/tutor",{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body)});
  return {status:res.status,data:await res.json()};
}
test("tutor route is reachable and links real curriculum sources",async()=>{
 const r=await request({message:"alertas y evidencia",context:"defensive-security",lang:"es"});
 assert.equal(r.status,200);
 assert.equal(r.data.engine,"curriculum-guide");
 assert.match(r.data.source.href,/^\/campus\/full\/cursos\/ciber-defensiva\/semana-\d+\.md$/);
 assert.ok(existsSync(resolve(r.data.source.href.replace("/campus/full/","campus/"))));
 assert.ok(r.data.reply.includes(r.data.source.title));
});
test("unsupported questions admit lack of match",async()=>{
 const r=await request({message:"zzzzzzzzzzzz",context:"governance",lang:"pt"});
 assert.equal(r.status,200);
 assert.equal(r.data.matched,false);
 assert.match(r.data.reply,/Não encontrei/);
});
test("invalid inputs and cross-origin requests are rejected",async()=>{
 assert.equal((await request({message:""})).status,400);
 assert.equal((await request({message:"test",context:"constructor"})).status,400);
 assert.equal((await request({message:"test",context:"cybersecurity"},{origin:"https://invalid.example"})).status,403);
 assert.equal((await request({message:"test"},{"sec-fetch-site":"cross-site"})).status,403);
});
test("model disabled for anonymous requests, no inference claim",async()=>{
 const old=process.env.SECURE_T_TUTOR_API_KEY;
 delete process.env.SECURE_T_TUTOR_API_KEY;
 process.env.SECURE_T_TUTOR_ENABLE_OLLAMA="1";
 try{
  const r=await request({message:"redes"});
  assert.equal(r.data.engine,"curriculum-guide");
 } finally{
  if(old===undefined)delete process.env.SECURE_T_TUTOR_API_KEY;else process.env.SECURE_T_TUTOR_API_KEY=old;
  process.env.SECURE_T_TUTOR_ENABLE_OLLAMA="0";
 }
});
test("authorized opt-in uses local HTTP model adapter and falls back honestly",async()=>{
 const fake=createServer(async(req,res)=>{
  assert.equal(req.url,"/api/chat");
  let raw=""; for await(const c of req)raw+=c;
  assert.equal(JSON.parse(raw).stream,false);
  res.setHeader("content-type","application/json");
  res.end(JSON.stringify({message:{content:"Local adapter test response"}}));
 });
 await new Promise(resolve=>fake.listen(0,"127.0.0.1",resolve));
 const oldUrl=process.env.OLLAMA_URL, oldKey=process.env.SECURE_T_TUTOR_API_KEY;
 process.env.SECURE_T_TUTOR_ENABLE_OLLAMA="1";
 process.env.SECURE_T_TUTOR_API_KEY="test-key-only";
 process.env.OLLAMA_URL="http://127.0.0.1:"+fake.address().port;
 try{
  const r=await request({message:"evidencia"},{ "x-secure-t-key":"test-key-only"});
  assert.equal(r.data.engine,"ollama-local");
  assert.equal(r.data.reply,"Local adapter test response");
  process.env.OLLAMA_URL="https://invalid.example";
  const blocked=await request({message:"evidencia"},{ "x-secure-t-key":"test-key-only"});
  assert.equal(blocked.data.engine,"curriculum-guide");
  assert.equal(blocked.data.modelUnavailable,true);
 } finally {
  fake.closeAllConnections();await new Promise(r=>fake.close(r));
  process.env.SECURE_T_TUTOR_ENABLE_OLLAMA="0";
  if(oldUrl===undefined)delete process.env.OLLAMA_URL;else process.env.OLLAMA_URL=oldUrl;
  if(oldKey===undefined)delete process.env.SECURE_T_TUTOR_API_KEY;else process.env.SECURE_T_TUTOR_API_KEY=oldKey;
 }
});
test.after(async()=>{
 if(before===undefined)delete process.env.SECURE_T_TUTOR_ENABLE_OLLAMA;else process.env.SECURE_T_TUTOR_ENABLE_OLLAMA=before;
 server.closeAllConnections();await new Promise(r=>server.close(r));db.close();rmSync(dir,{recursive:true,force:true});
});
