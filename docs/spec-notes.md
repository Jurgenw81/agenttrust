# Open Agentic Web MVP 0.3 — implementation notes

Reference: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md

The public site manifest is `agent-manifest.json`. Its `networks` entries identify a network by `name`, `front_man` and `hocon`. The latter points to the resolved network JSON. A browser runtime must execute the graph; static checks do not prove this.

## Current checks
- Manifest fetch and JSON parse (browser CORS applies).
- `networks` array and required publication fields.
- Unique network names.
- Linked JSON graph retrieval.
- `tools` array and front agent existence.
- Duplicate agent names.

## Limitations
- No normative schema validation or HOCON parsing.
- No execution of the official browser runtime.
- No cross-site user consent, MCP, or private context verification.
- Network errors and CORS errors may be indistinguishable in browsers.
- No security or behavioral certification.

## Runtime integration plan
Use the official `skills/agentify-website/runtime` bundle and `boot()` API, publish AgentTrust's own network, and add read-only site actions for inspection results. Keep visitor model credentials in the official browser runtime and never send them to AgentTrust's servers.
