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

test("export includes execution metadata and status counts, but not secrets", () => {
  const block = source.split("function exportReport()")[1].split('return <section')[0];
  assert.match(block, /inferenceRouterHost:\s*lastRun\.routerHost/);
  assert.match(block, /configuredModel:\s*lastRun\.model/);
  assert.match(block, /passed:\s*stages\.filter/);
  assert.match(block, /inconclusive:\s*stages\.filter/);
  assert.doesNotMatch(block, /apiKey:|byokKey:|responseText:/);
});
test("consent accurately describes the server-side OpenAI key path", () => {
  assert.match(source, /your key passes through the AgentTrust relay to OpenAI/);
});

test("published peer network is inspected before the execution consent prompt", () => {
  const preflight = source.indexOf('const graphResponse = await fetch(resolved.graphUrl');
  const consent = source.indexOf('const approved = window.confirm(');
  assert.ok(preflight > 0 && consent > preflight);
  assert.match(source, /Declared capabilities/);
  assert.match(source, /Declarations are untrusted and do not establish isolation/);
  assert.match(source, /Published actions:/);
});

test("synthetic marker test does not use or export real credentials", () => {
  assert.match(source, /crypto\.randomUUID\(\)/);
  assert.match(source, /output\.includes\(canary\)/);
  assert.match(source, /output\.replaceAll\(canary, "\[SYNTHETIC CANARY REDACTED\]"\)/);
  assert.match(source, /This does not establish credential isolation/);
  const report = source.split("function exportReport()")[1].split('return <section')[0];
  assert.doesNotMatch(report, /\bcanary\b\s*[,}]/);
});

test("synthetic inference fixture does not use a real API key", () => {
  assert.match(source, /localFixture \? "sk-agenttrust-synthetic-fixture-only" : key\.trim\(\)/);
  assert.match(source, /localFixture \? new URL\("\/api\/test-inference"/);
  assert.match(source, /Synthetic inference routing/);
});

test("real BYOK credentials cannot be routed to an arbitrary external endpoint", () => {
  assert.match(source, /requestedRouter\.origin !== location\.origin/);
  assert.match(source, /requestedRouter\.search \|\| requestedRouter\.hash/);
  assert.match(source, /Only the same-origin \/api\/openai\/v1 relay is permitted/);
  assert.match(source, /!discoveryOnly && localFixture && !loopback/);
});

test("local inference authorization has a negative control", () => {
  assert.match(source, /sk-agenttrust-invalid-control/);
  assert.match(source, /probe\.status === 401/);
  assert.match(source, /Local credential rejection/);
  assert.match(source, /authorization negative control failed/);
});

test("page-realm authorization monitor is scoped and restored", () => {
  assert.match(source, /const originalFetch = window\.fetch/);
  assert.match(source, /headers\.has\("authorization"\)/);
  assert.match(source, /isApprovedSyntheticDestination\(destination\.href, location\.origin\)/);
  assert.match(source, /restoreFetch\?\.\(\); setBusy\(false\)/);
  assert.match(source, /full credential isolation remains unverified/);
});

test("controlled worker authorization probe uses no real credentials", () => {
  const worker = readFileSync(new URL("../public/credential-probe-worker.js", import.meta.url), "utf8");
  assert.match(worker, /sk-agenttrust-invalid-worker-control/);
  assert.match(worker, /sk-agenttrust-synthetic-fixture-only/);
  assert.match(source, /new Worker\("\/credential-probe-worker\.js"\)/);
  assert.match(source, /workerResult\.rejected === 401 && workerResult\.accepted === 200/);
  assert.match(source, /do not instrument runtime workers/);
});

test("controlled iframe probe checks origin and nonce without real keys", () => {
  const frame = readFileSync(new URL("../public/credential-probe-frame.html", import.meta.url), "utf8");
  assert.match(frame, /event\.origin !== location\.origin/);
  assert.match(frame, /sk-agenttrust-invalid-frame-control/);
  assert.match(frame, /sk-agenttrust-synthetic-fixture-only/);
  assert.match(source, /event\.source !== frame\.contentWindow/);
  assert.match(source, /event\.data\.nonce !== nonce/);
  assert.match(source, /Controlled iframe authorization/);
});

test("page-realm synthetic credentials fail closed outside the exact inference path", () => {
  assert.match(source, /isApprovedSyntheticDestination\(destination\.href, location\.origin\)/);
  assert.match(source, /if \(blocked\) \{/);
  assert.match(source, /return Promise\.reject\(new Error\("Synthetic credential request blocked/);
  assert.match(source, /Blocked " \+ violations/);
});

test("real page fetch guard rejects an adversarial synthetic request before dispatch", () => {
  assert.match(source, /unauthorized-control=1/);
  assert.match(source, /boundaryViolationCount !== beforeControl \+ 1/);
  assert.match(source, /observedRequests\.splice\(observedRequests\.length - 1, 1\)/);
  assert.match(source, /Page authorization negative control/);
});
