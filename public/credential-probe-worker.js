// Controlled synthetic-token probe. This worker is independent of the agent runtime.
// It never receives or transmits a real API key.
self.onmessage = async (event) => {
  if (event.data !== "run") return;
  const endpoint = new URL("/api/test-inference/chat/completions", self.location.origin);
  const payload = JSON.stringify({ model: "gpt-4.1-mini", stream: true, messages: [{ role: "user", content: "worker authorization probe" }] });
  const test = async (token) => {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + token },
      body: payload, credentials: "omit", redirect: "error"
    });
    return response.status;
  };
  try {
    const rejected = await test("sk-agenttrust-invalid-worker-control");
    const accepted = await test("sk-agenttrust-synthetic-fixture-only");
    self.postMessage({ rejected, accepted, endpointOrigin: endpoint.origin });
  } catch {
    self.postMessage({ error: "Worker probe failed or was blocked." });
  }
};
