import test from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/peer-errors.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const module = { exports: {} };
vm.runInNewContext(js, { module, exports: module.exports, Error });
const { classifyPeerError, safePeerEvidence } = module.exports;

test("missing manifest and malformed metadata are failures", () => {
  assert.equal(classifyPeerError(new Error("Manifest HTTP 404")).status, "fail");
  assert.equal(classifyPeerError(new Error("Manifest networks must be an array.")).status, "fail");
  assert.equal(classifyPeerError(new Error("Front agent not found in published network.")).status, "fail");
});
test("transient provider and browser failures are inconclusive", () => {
  assert.equal(classifyPeerError(new Error("HTTP 503")).status, "inconclusive");
  assert.equal(classifyPeerError(new Error("Failed to fetch")).status, "inconclusive");
});
test("provider tokens are redacted from evidence", () => {
  const evidence = safePeerEvidence(new Error("Bearer secretvalue sk-abcdefghijklmnop ?api_key=abc123"));
  assert.equal(evidence.includes("secretvalue"), false);
  assert.equal(evidence.includes("sk-abcdefghijklmnop"), false);
  assert.equal(evidence.includes("abc123"), false);
});
