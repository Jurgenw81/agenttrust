// Fetch the upstream Open Agentic Web browser runtime into Next.js public assets.
// This requires git and internet access on first run. Upstream is Apache-2.0 licensed.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const output = resolve("public/runtime");
const marker = join(output, "index.js");
if (existsSync(marker) && !process.argv.includes("--refresh")) {
  console.log("Reference browser runtime already present.");
  process.exit(0);
}
const temp = mkdtempSync(join(tmpdir(), "agenttrust-runtime-"));
try {
  const repository = "https://github.com/cognizant-ai-labs/agentic-web.git";
  const revision = process.env.AGENTIC_WEB_REF || "main";
  execFileSync("git", ["clone", "--depth", "1", "--filter=blob:none", "--sparse", "--branch", revision, repository, temp], { stdio: "inherit" });
  execFileSync("git", ["-C", temp, "sparse-checkout", "set", "skills/agentify-website/runtime"], { stdio: "inherit" });
  const source = join(temp, "skills/agentify-website/runtime");
  if (!existsSync(join(source, "index.js"))) throw new Error("Upstream runtime index.js missing.");
  rmSync(output, { recursive: true, force: true });
  cpSync(source, output, { recursive: true });
  const commit = execFileSync("git", ["-C", temp, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  writeFileSync(join(output, "UPSTREAM_COMMIT.txt"), commit + "\n");
  console.log("Installed upstream runtime at", commit);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
