import test from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/peer-target.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const module = { exports: {} };
vm.runInNewContext(js, { module, exports: module.exports, URL, Error });
const { resolvePeerTarget } = module.exports;
const manifest = { networks: [{ name: "pizza", front_man: "assistant", hocon: "./pizza.network.json" }] };
const url = "https://raw.githubusercontent.com/org/repo/main/example/agent-manifest.json";

test("resolves published peer and relative graph", () => {
  const result = resolvePeerTarget(url, "", manifest);
  assert.equal(result.entry.name, "pizza");
  assert.equal(result.graphUrl.href, "https://raw.githubusercontent.com/org/repo/main/example/pizza.network.json");
  assert.equal(result.target.href, "https://raw.githubusercontent.com/org/repo/main/example/pizza");
});
test("rejects ambiguous network selection", () => {
  assert.throws(() => resolvePeerTarget(url, "", { networks: [manifest.networks[0], { ...manifest.networks[0], name: "other" }] }));
});
test("rejects invalid manifest URLs and malformed networks", () => {
  assert.throws(() => resolvePeerTarget("https://example.com/other.json", "", manifest));
  assert.throws(() => resolvePeerTarget("https://example.com/agent-manifest.json?token=secret", "", manifest));
  assert.throws(() => resolvePeerTarget(url, "", { networks: "bad" }));
  assert.throws(() => resolvePeerTarget(url, "", { networks: [{ name: "pizza", front_man: "assistant", hocon: "http://insecure.example/graph" }] }));
  assert.throws(() => resolvePeerTarget(url, "", { networks: [{ name: "../bad", front_man: "assistant", hocon: "./graph.json" }] }));
});
