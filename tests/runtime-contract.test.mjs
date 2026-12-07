import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../components/PeerExecution.tsx", import.meta.url), "utf8");

test("runtime permission is scoped to the peer origin", () => {
  assert.match(source, /engine\.runtimeAllowedPeers\.add\(base\.origin\)/);
  assert.match(source, /engine\.onConsent\s*=\s*async\s*\(\)\s*=>\s*"decline"/);
});
test("peer execution requests the exact selected published network", () => {
  assert.match(source, /const target = resolved\.target/);
  assert.match(source, /engine\.resolveRemote\(target\.href/);
  assert.match(source, /window\.confirm\(/);
});
test("peer reports do not export model credentials or response text", () => {
  const block = source.split("function exportReport()")[1].split('return <section')[0];
  assert.doesNotMatch(block, /response:\s*answer/);
  assert.doesNotMatch(block, /\bkey\s*[,}]/);
  assert.match(block, /responseAvailable:\s*Boolean\(answer\)/);
});
