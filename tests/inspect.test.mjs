import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import vm from "node:vm";

const source = readFileSync(new URL("../lib/inspect.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
function harness(fetchImpl) {
  const module = { exports: {} };
  const context = { module, exports: module.exports, URL, AbortController, setTimeout, clearTimeout, Date, fetch: fetchImpl };
  vm.runInNewContext(js, context);
  return module.exports.inspectManifest;
}
const response = body => ({ ok: true, status: 200, headers: new Headers(), text: async () => JSON.stringify(body) });
test("rejects insecure public URLs without fetching", async () => {
  const inspect = harness(() => { throw new Error("should not fetch"); });
  const result = await inspect("http://example.org/");
  assert.equal(result.checks[0].status, "fail");
});
test("reports a valid manifest and linked front agent", async () => {
  const requests = [];
  const inspect = harness(async url => {
    requests.push(url);
    return response(requests.length === 1 ?
      { networks: [{ name: "test", front_man: "entry", hocon: "./test.network.json" }] } :
      { tools: [{ name: "entry", function: { description: "Test" }, instructions: "Test" }] });
  });
  const result = await inspect("https://example.org/");
  assert.equal(result.networks[0], "test");
  assert.equal(result.checks.find(c => c.id === "network-0-front").status, "pass");
  assert.equal(result.checks.find(c => c.id === "network-0-runtime").status, "inconclusive");
  assert.equal(requests[0], "https://example.org/agent-manifest.json");
  assert.equal(requests[1], "https://example.org/test.network.json");
});
test("detects missing front agent", async () => {
  let count = 0;
  const inspect = harness(async () => response(++count === 1 ?
    { networks: [{ name: "test", front_man: "missing", hocon: "test.network.json" }] } :
    { tools: [{ name: "entry" }] }));
  const result = await inspect("https://example.org/agent-manifest.json");
  assert.equal(result.checks.find(c => c.id === "network-0-front").status, "fail");
});
test("does not mistake network failures for invalid manifests", async () => {
  const inspect = harness(async () => { throw new TypeError("Failed to fetch"); });
  const result = await inspect("https://example.org/");
  assert.equal(result.checks.find(c => c.id === "fetch").status, "inconclusive");
});

test("classifies missing manifest as FAIL, not a network error", async () => {
  const inspect = harness(async () => ({ ok: false, status: 404, headers: new Headers() }));
  const result = await inspect("https://example.org/");
  assert.equal(result.checks.find(c => c.id === "fetch").status, "fail");
  assert.match(result.checks.find(c => c.id === "fetch").evidence, /404/);
});
test("classifies missing declared network definition as FAIL", async () => {
  let n = 0;
  const inspect = harness(async () => ++n === 1
    ? response({ networks: [{ name: "test", front_man: "entry", hocon: "missing.network.json" }] })
    : ({ ok: false, status: 410, headers: new Headers() }));
  const result = await inspect("https://example.org/");
  assert.equal(result.checks.find(c => c.id === "network-0-definition-fetch").status, "fail");
});
test("preserves inconclusive for HTTP 503", async () => {
  const inspect = harness(async () => ({ ok: false, status: 503, headers: new Headers() }));
  const result = await inspect("https://example.org/");
  assert.equal(result.checks.find(c => c.id === "fetch").status, "inconclusive");
});

test("flags missing site router and peer policy metadata", async () => {
  const inspect = harness(async () => response({ networks: [{ name: "test", front_man: "entry", hocon: "test.network.json" }] }));
  const result = await inspect("https://example.org/");
  assert.equal(result.checks.find(c => c.id === "router").status, "fail");
  assert.equal(result.checks.find(c => c.id === "peer-policy").status, "fail");
});
test("validates network model and agent description", async () => {
  let n = 0;
  const inspect = harness(async () => response(++n === 1
    ? { llm_router: { byok_router: "https://api.example.org" }, peer_policy: { mode: "closed" },
        networks: [{ name: "test", front_man: "entry", hocon: "test.network.json" }] }
    : { llm_config: { model_name: "test-model" }, tools: [{ name: "entry", function: { description: "Test" } }] }));
  const result = await inspect("https://example.org/");
  assert.equal(result.checks.find(c => c.id === "router").status, "pass");
  assert.equal(result.checks.find(c => c.id === "peer-policy").status, "pass");
  assert.equal(result.checks.find(c => c.id === "network-0-model").status, "pass");
  assert.equal(result.checks.find(c => c.id === "network-0-agents").status, "pass");
});

test("inspects reference-shaped manifest and resolved network", async () => {
  const calls = [];
  const manifest = {
    brand: { name: "Fixture" },
    llm_router: { byok_router: "https://router.example.org/v1" },
    peer_policy: { mode: "closed" },
    allowed_peers: [],
    actions: { version: 1, module: "./site-actions.js", agentTools: ["read_state"] },
    networks: [{ name: "fixture", front_man: "front", hocon: "./fixture.network.json" }]
  };
  const graph = {
    llm_config: { model_name: "test-model" },
    tools: [{ name: "front", function: { description: "Test front agent", parameters: { type: "object" } }, instructions: "Answer safely." }]
  };
  const inspect = harness(async url => {
    calls.push(url);
    return response(calls.length === 1 ? manifest : graph);
  });
  const result = await inspect("https://agent.example.org/");
  assert.equal(result.networks.join(","), "fixture");
  for (const id of ["root", "router", "peer-policy", "allowed-peers", "actions", "networks",
    "network-0-fields", "network-0-unique", "network-0-definition-fetch",
    "network-0-model", "network-0-agents", "network-0-front", "network-0-agent-unique"]) {
    assert.equal(result.checks.find(c => c.id === id)?.status, "pass", id);
  }
  assert.equal(result.checks.find(c => c.id === "network-0-runtime")?.status, "inconclusive");
  assert.equal(result.checks.find(c => c.id === "consent")?.status, "inconclusive");
});
test("rejects malformed peer and action declarations", async () => {
  const inspect = harness(async () => response({
    llm_router: { byok_router: "https://router.example.org/v1" },
    peer_policy: { mode: "closed" },
    allowed_peers: [42],
    actions: { agentTools: [false] },
    networks: [{ name: "test", front_man: "entry", hocon: "test.network.json" }]
  }));
  const result = await inspect("https://agent.example.org/");
  assert.equal(result.checks.find(c => c.id === "allowed-peers")?.status, "fail");
  assert.equal(result.checks.find(c => c.id === "actions")?.status, "fail");
});
