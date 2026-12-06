import { NextResponse } from "next/server";
import { inspectManifest } from "../../../lib/inspect";
import { fetchPublicJson } from "../../../lib/server-fetch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let input: unknown;
  try {
    if (Number(request.headers.get("content-length") || 0) > 4096) {
      return NextResponse.json({ error: "Request too large." }, { status: 413 });
    }
    const body = await request.json() as { url?: unknown };
    input = body?.url;
    if (typeof input !== "string" || input.length > 2048) {
      return NextResponse.json({ error: "Expected a URL string (maximum 2048 characters)." }, { status: 400 });
    }
    const parsed = new URL(input);
    if (parsed.protocol !== "https:" || parsed.port || parsed.username || parsed.password) {
      return NextResponse.json({ error: "Public HTTPS URL required." }, { status: 400 });
    }
    const report = await inspectManifest(input, fetchPublicJson);
    return NextResponse.json(report, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: "Invalid request: " + String(error) }, { status: 400 });
  }
}
