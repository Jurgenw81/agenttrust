import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import { HttpStatusError } from "./inspect";

// Intentionally IPv4-only: DNS is resolved and the validated address is pinned to the socket.
// No redirects, proxies, IP literals, custom ports, or credentials.
function publicIPv4(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some(x => !Number.isInteger(x) || x < 0 || x > 255)) return false;
  const [a,b,c] = p;
  if (a === 0 || a === 10 || a === 127 || a >= 224 || a === 169 && b === 254 ||
      a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 ||
      a === 100 && b >= 64 && b <= 127 || a === 198 && (b === 18 || b === 19) ||
      a === 192 && b === 0 && (c === 0 || c === 2) ||
      a === 192 && b === 88 && c === 99 ||
      a === 198 && b === 51 && c === 100 ||
      a === 203 && b === 0 && c === 113) return false;
  return true;
}

export async function fetchPublicJson(input: URL): Promise<unknown> {
  const url = new URL(input);
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
      !url.hostname.includes(".") || isIP(url.hostname) ||
      url.hostname.toLowerCase().endsWith(".local") ||
      url.hostname.toLowerCase().endsWith(".internal")) {
    throw new Error("Server inspection only supports public HTTPS hostnames on port 443.");
  }
  const records = await lookup(url.hostname, { family: 4, all: true, verbatim: true });
  if (!records.length || records.some(r => !publicIPv4(r.address))) {
    throw new Error("Host resolves to a private, reserved, or unsupported address.");
  }
  const pinned = records[0].address;
  const body = await new Promise<string>((resolve, reject) => {
    const req = request(url, {
      method: "GET",
      timeout: 8000,
      maxHeaderSize: 16384,
      lookup: (_host, opts, callback) => {
        // Node may invoke lookup(hostname, callback) or lookup(hostname, options, callback).
        const cb = typeof opts === "function" ? opts : callback;
        if (typeof cb !== "function") throw new Error("Missing DNS lookup callback.");
        if (typeof opts !== "function" && opts?.all) {
          cb(null, [{ address: pinned, family: 4 }]);
        } else {
          cb(null, pinned, 4);
        }
      },
      headers: { accept: "application/json", "user-agent": "AgentTrust/0.4 (+public-manifest-inspection)" }
    }, res => {
      if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        reject(res.statusCode === 404 || res.statusCode === 410
          ? new HttpStatusError(res.statusCode)
          : new Error("HTTP " + (res.statusCode || "unknown") + " (redirects are not followed)"));
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 1024 * 1024) {
          res.destroy(new Error("Response exceeds 1 MiB."));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("Request timed out.")));
    req.on("error", reject);
    req.end();
  });
  return JSON.parse(body) as unknown;
}
