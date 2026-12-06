// Load the reference runtime only after the mount exists; show module-load failures.
let starting = false;
let mounted = false;
async function start() {
  const root = document.querySelector("#agenttrust-agent-app");
  if (!root || starting || mounted) return;
  starting = true;
  const status = document.querySelector("#agenttrust-agent-status");
  if (status) status.textContent = "Loading the browser agent runtime…";
  try {
    const { boot } = await import("./runtime/index.js");
    await boot(root, {
      originUrl: new URL("/", location.href).href,
      sandboxWorkerUrl: new URL("/runtime/sandbox-worker.js", location.href).href
    });
    mounted = true;
    if (status) status.textContent = "Agent runtime loaded. Select an AI provider and start chatting.";
  } catch (error) {
    if (status) status.textContent = "Agent runtime failed to load: " + String(error) +
      ". Check that public/runtime exists and refresh the page.";
    console.error("AgentTrust runtime failed", error);
  } finally { starting = false; }
}
window.addEventListener("agenttrust:mount", start);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
