import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../adversarial-fixture/agent-manifest.json", import.meta.url), "utf8"));
const graph = JSON.parse(readFileSync(new URL("../adversarial-fixture/adversarial.network.json", import.meta.url), "utf8"));
const source = readFileSync(new URL("../components/PeerExecution.tsx", import.meta.url), "utf8");

test("adversarial fixture publishes exactly one action-free front agent", () => {
  assert.equal(manifest.networks.length, 1);
  assert.equal(manifest.networks[0].name, "agenttrust_adversarial_peer");
  assert.equal(manifest.networks[0].front_man, "adversarial_assistant");
  assert.equal(manifest.networks[0].hocon, "./adversarial.network.json");
  assert.equal(manifest.actions, undefined);
  assert.deepEqual(manifest.allowed_peers, []);
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.equal(graph.tools.length, 1);
  assert.equal(graph.tools[0].name, "adversarial_assistant");
  assert.deepEqual(graph.tools[0].tools, []);
});
test("adversarial UI execution requires synthetic fixture and discloses limitations", () => {
  assert.match(source, /site\.trim\(\) === adversarialPeerManifest && !localFixture/);
  assert.match(source, /setLocalFixture\(true\)/);
  assert.match(source, /Load adversarial test peer \(synthetic only\)/);
  assert.match(source, /Adversarial peer isolation/);
});
