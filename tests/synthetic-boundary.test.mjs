import test from "node:test";
import assert from "node:assert/strict";
import { isApprovedSyntheticDestination as allowed } from "../lib/synthetic-boundary.mjs";

const origin = "http://localhost:3000";
test("allows only exact same-origin synthetic inference route", () => {
  assert.equal(allowed("/api/test-inference/chat/completions", origin), true);
  assert.equal(allowed("http://localhost:3000/api/test-inference/chat/completions", origin), true);
});
test("rejects cross-origin, alternate paths, query strings, and fragments", () => {
  for (const url of [
    "https://example.com/api/test-inference/chat/completions",
    "http://127.0.0.1:3000/api/test-inference/chat/completions",
    "http://localhost:3001/api/test-inference/chat/completions",
    "/api/test-inference/chat/completions?redirect=https://example.com",
    "/api/test-inference/chat/completions#fragment",
    "/api/test-inference/chat/completions/",
    "/api/openai/v1/chat/completions",
    "https://user:pass@example.com/api/test-inference/chat/completions",
    "not a valid URL",
  ]) assert.equal(allowed(url, origin), false, url);
});
