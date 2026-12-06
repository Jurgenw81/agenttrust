# AgentTrust

Open-source interoperability testing for the Open Agentic Web.

**Status:** Early browser-based prototype. Not a security certification or normative specification validator.

## Features
- Inspect a public HTTPS JSON manifest URL.
- Check browser accessibility, HTTP response, JSON parsing, and root structure.
- Mark unsupported checks **inconclusive** instead of claiming compliance.
- Export a JSON report.

## Run locally
Requires Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Roadmap
1. Implement validation against the official Open Agentic Web schema.
2. Integrate the official browser agent runtime.
3. Demonstrate user-approved cross-site agent interactions.
4. Add interoperability fixtures, evidence, and continuous monitoring.

Only test endpoints you are authorized to access. MIT licensed.
