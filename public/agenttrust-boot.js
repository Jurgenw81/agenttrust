// Browser module: mount the official Open Agentic Web runtime once React has rendered.
import { boot } from "./runtime/index.js";
let starting = false;
let mounted = false;
async function start() {
  const root = document.querySelector("#agenttrust-agent-app");
  if (!root || starting || mounted) return;
  starting = true;
  const status = document.querySelector("#agenttrust-agent-status");
  try {
    await boot(root, {
      originUrl: new URL("/", location.href).href,
      sandboxWorkerUrl: new URL("/runtime/sandbox-worker.js", location.href).href
    });
    mounted = true;
    if (status) status.textContent = "Browser agent runtime loaded. Configure your AI provider key to chat.";
  } catch (error) {
    if (status) status.textContent = "Agent runtime failed to load: " + String(error);
    console.error("AgentTrust runtime failed", error);
  } finally { starting = false; }
}
window.addEventListener("agenttrust:mount", start);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
