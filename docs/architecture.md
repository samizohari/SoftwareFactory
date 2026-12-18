# Browser-only architecture

This document records the first agreed technical direction for Software Factory.

## Technology constraints

Use HTML, CSS, and vanilla JavaScript only. The application is delivered as static browser assets. There is no backend service or server-side database in the planned architecture.

### Browser storage

Use Local Storage for compact, non-sensitive state:
- task metadata and selected issue references
- workflow status and retry counters
- agent summaries and check outcomes
- UI preferences

Use IndexedDB later if run logs, artifacts, or structured data become too large for Local Storage. Neither browser store is a secure vault, a cross-device database, or a backup.

### GitHub integration

Keep GitHub REST API access behind a dedicated JavaScript adapter. Never place a GitHub personal access token, OAuth client secret, or other long-lived credential in Local Storage or source code. The authentication design must account for the fact that a browser-only public client cannot keep a client secret confidential.

### Agent model

Agents are distinct logical roles with explicit input/output contracts. AI execution is not implemented merely by defining these roles; it requires a configured AI provider integration. The orchestrator owns state transitions, retry limits, quality gates, and audit records.

## Safety policy

- Use task branches; do not develop directly on `main`.
- Treat missing checks as `not verified`, never as passed.
- Stop after a bounded number of retries and request human intervention.
- Do not auto-merge or deploy.
- Require human approval for consequential GitHub actions.

## First delivery boundary

The current GitHub Pages site is a static starter UI. The next implementation step is to split it into maintainable HTML, CSS, and JavaScript modules and add a Local Storage-backed task/workflow model. No AI agents or GitHub write workflow should be claimed until they are actually implemented and tested.
