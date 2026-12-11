import test from "node:test";
import assert from "node:assert/strict";
import { api, ApiError } from "../client/src/lib/api.ts";
test("HTML SPA fallback cannot masquerade as an available API", async () => {
  const previous = globalThis.fetch;
  try {
    for (const status of [200, 404]) {
      globalThis.fetch = async () => new Response("<!doctype html><title>Campus</title>", {status, headers:{"content-type":"text/html"}});
      await assert.rejects(api.verify("ST-AAAAA-BBBBB"), e => e instanceof ApiError && e.status === 503);
    }
    globalThis.fetch = async () => Response.json({error:"Credential not found"}, {status:404});
    await assert.rejects(api.verify("ST-AAAAA-BBBBB"), e => e instanceof ApiError && e.status === 404);
    globalThis.fetch = async () => Response.json({valid:true, code:"ST-AAAAA-BBBBB"});
    assert.equal((await api.verify("ST-AAAAA-BBBBB")).valid,true);
  } finally { globalThis.fetch = previous; }
});
