import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => JSON.parse(readFileSync(new URL("../peer-fixture/" + file, import.meta.url), "utf8"));

test("action-free test peer publishes one exact runnable front agent", () => {
  const manifest = read("agent-manifest.json");
  const network = read("echo.network.json");
  assert.equal(manifest.networks.length, 1);
  assert.equal(manifest.networks[0].name, "agenttrust_echo_peer");
  assert.equal(manifest.networks[0].hocon, "./echo.network.json");
  assert.equal(manifest.networks[0].front_man, "echo_assistant");
  assert.equal(network.tools.filter(tool => tool.name === manifest.networks[0].front_man).length, 1);
  assert.equal(network.tools[0].tools.length, 0);
  assert.equal(manifest.actions, undefined);
  assert.equal(manifest.peer_policy.mode, "closed");
});
