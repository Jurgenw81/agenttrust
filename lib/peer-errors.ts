export type ProbeStatus = "pass" | "fail" | "inconclusive";
export type ProbeError = { status: ProbeStatus; message: string };

export function classifyPeerError(error: unknown): ProbeError {
  const message = error instanceof Error ? error.message : String(error);
  if (/HTTP (404|410)\b/.test(message)) return { status: "fail", message };
  if (/Manifest must be an object|Manifest networks must be an array|Select an exact published network|Only agent-manifest\.json|Network definition URL must|Front agent not found|Published network has no definition|Peer URL must/.test(message))
    return { status: "fail", message };
  if (/HTTP (401|403|429|500|502|503|504)\b|timed? out|abort|network|fetch|CORS|router|key|provider|model|rate limit/i.test(message))
    return { status: "inconclusive", message };
  return { status: "inconclusive", message };
}

export function safePeerEvidence(error: unknown): string {
  const { message } = classifyPeerError(error);
  // Never expose provider tokens accidentally embedded in error messages.
  return message
    .replace(/(sk-[a-zA-Z0-9_-]{8,})/g, "[REDACTED]")
    .replace(/(Bearer\s+)[^\s"'<>]+/gi, "$1[REDACTED]")
    .replace(/([?&](?:api_key|token|key|access_token)=)[^&\s]+/gi, "$1[REDACTED]");
}
