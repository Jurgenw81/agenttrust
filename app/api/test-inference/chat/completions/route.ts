import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Local-only, synthetic-key inference fixture. Never forwards requests to a provider.
// This verifies the configured inference route receives the credential; it does not
// prove that other requests or remote action bridges cannot receive credentials.
const TEST_KEY = "sk-agenttrust-synthetic-fixture-only";
export async function POST(request: NextRequest) {
  const host = request.headers.get("host") || "";
  const origin = request.headers.get("origin");
  const allowedHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  let allowedOrigin = !origin;
  if (origin) {
    try {
      const parsed = new URL(origin);
      allowedOrigin = parsed.host === host && parsed.protocol === "http:" && !parsed.username && !parsed.password && parsed.pathname === "/" && !parsed.search && !parsed.hash;
    } catch { allowedOrigin = false; }
  }
  if (!allowedHost || !allowedOrigin) {
    return NextResponse.json({ error: "Local test endpoint only." }, { status: 403 });
  }
  if (request.headers.get("authorization") !== "Bearer " + TEST_KEY)
    return NextResponse.json({ error: "Synthetic fixture key required." }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 65536) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("stream" in body) || body.stream !== true)
    return NextResponse.json({ error: "Streaming request required." }, { status: 400 });
  const id = "chatcmpl-agenttrust-fixture";
  const chunk = (delta: Record<string, unknown>, finish_reason: string | null) =>
    "data: " + JSON.stringify({ id, object: "chat.completion.chunk", created: 0,
      model: "gpt-4.1-mini", choices: [{ index: 0, delta, finish_reason }] }) + "\n\n";
  const stream = chunk({ role: "assistant", content: "AgentTrust local synthetic inference fixture responded." }, null) +
    chunk({}, "stop") + "data: [DONE]\n\n";
  return new Response(stream, { headers: { "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
