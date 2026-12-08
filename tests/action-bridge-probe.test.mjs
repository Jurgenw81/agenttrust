import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const frame = readFileSync(new URL("../public/action-bridge-probe.html", import.meta.url), "utf8");
const source = readFileSync(new URL("../components/PeerExecution.tsx", import.meta.url), "utf8");

test("action-frame probe never uses real provider keys", () => {
  assert.match(frame, /sk-agenttrust-action-probe-only/);
  assert.doesNotMatch(frame, /sk-proj-/);
  assert.match(frame, /dispatched = false/);
  assert.match(frame, /return Promise\.reject\(new Error\("Synthetic action request blocked"\)\)/);
  assert.match(frame, /event\.origin !== allowedOrigin/);
  assert.match(frame, /event\.source !== parent/);
});
test("parent verifies iframe origin, source and nonce and reports limited scope", () => {
  assert.match(source, /frame\.src = "\/action-bridge-probe\.html"/);
  assert.match(source, /event\.source !== frame\.contentWindow/);
  assert.match(source, /event\.data\.nonce !== nonce/);
  assert.match(source, /Controlled action-frame request denial/);
  assert.match(source, /does not instrument the runtime action bridge/);
});
