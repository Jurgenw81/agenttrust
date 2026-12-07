import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Same-origin relay for the browser runtime. The visitor supplies their own
// OpenAI API key per request; this server never stores or logs it.
export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  if (!/^Bearer sk-[^\s]{8,}$/.test(authorization)) {
    return NextResponse.json({ error: "Enter a valid OpenAI API key in Advanced inference settings." }, { status: 401 });
  }
  if (Number(request.headers.get("content-length") || 0) > 65536) {
    return NextResponse.json({ error: "Request too large." }, { status: 413 });
  }
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 65536) return NextResponse.json({ error: "Request too large." }, { status: 413 });
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid JSON body.");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
  }
  if (!Array.isArray(body.messages) || typeof body.model !== "string" ||
      !/^gpt-[a-zA-Z0-9._-]{1,60}$/.test(body.model) || body.stream !== true) {
    return NextResponse.json({ error: "Expected streaming OpenAI chat completions with a GPT model." }, { status: 400 });
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  try {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!upstream.ok) {
      return NextResponse.json({ error: "OpenAI request failed. Check your API key, model access and account billing.", providerStatus: upstream.status }, { status: upstream.status });
    }
    if (!upstream.body) return NextResponse.json({ error: "Provider returned no stream." }, { status: 502 });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") || "text/event-stream",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "OpenAI inference request timed out or failed." }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
