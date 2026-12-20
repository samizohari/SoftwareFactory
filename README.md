# Software Factory

## Project direction

Software Factory is a browser-based, GitHub-first multi-agent software development workspace. The agreed implementation stack is strictly:

- HTML5 for structure
- CSS3 for presentation
- Vanilla JavaScript (ES modules) for application logic
- Browser Local Storage for small persistent records and preferences
- IndexedDB as a future browser-native option for larger task histories and artifacts
- GitHub REST API for repository, issue, branch, commit, and pull-request operations

There will be no application backend, Node.js runtime, C#/.NET service, or frontend framework in this architecture.

## Current published application

The existing GitHub Pages application is a static HTML/CSS/JavaScript workspace with Home and Calculator views. This is the starting UI, not yet the multi-agent execution engine.

## Target architecture

The browser application will contain these logical modules:

1. **Workspace UI** — task list, task details, agent activity, run history, and settings.
2. **Orchestrator** — coordinates a task's lifecycle, dependencies, quality gates, and bounded retries.
3. **Issue Agent** — reads a GitHub issue and produces a structured task brief and acceptance criteria.
4. **Developer Agent** — proposes implementation changes for the selected task.
5. **Test Agent** — runs or coordinates available checks and reports evidence.
6. **Code Review Agent** — reviews proposed changes for correctness and maintainability.
7. **Security Agent** — checks for security risks, exposed secrets, and unsafe patterns.
8. **Pull Request Agent** — prepares and opens a pull request only after required gates pass.
9. **Local data layer** — stores non-sensitive workspace data in Local Storage; IndexedDB may be added when data volume justifies it.
10. **GitHub adapter** — isolates GitHub API calls from the UI and orchestration logic.

Agents are logical roles. Their actual AI reasoning will require an explicitly configured AI provider/API integration; the current static application does not yet execute autonomous AI agents.

## Workflow

```mermaid
flowchart TD
    A[Select GitHub issue] --> B[Issue Agent: task brief]
    B --> C[Orchestrator: plan and assign]
    C --> D[Developer Agent]
    D --> E[Test Agent]
    E --> F[Code Review Agent]
    F --> G[Security Agent]
    G --> H{All required gates pass?}
    H -- No --> I[Record findings and retry]
    I --> D
    H -- Yes --> J[Prepare pull request]
    J --> K[Human review and approval]
    K --> L[Human-controlled merge]
```

## Persistence and browser security

- Local Storage is for small, non-sensitive records such as task metadata, UI preferences, workflow state, and summaries.
- Do not store GitHub personal access tokens, OAuth secrets, or other credentials in Local Storage.
- Use a secure authorization approach for GitHub access. A browser-only application must not embed a client secret or pretend that a public client can safely protect one.
- Browser storage is local to the browser profile and can be cleared by the user. It is not a shared database or a backup.
- Consider IndexedDB for larger structured records, logs, and artifacts.

## Safety and human control

- Work on a dedicated task branch, never directly on the default branch.
- Use least-privilege GitHub permissions.
- Never expose credentials in prompts, logs, commits, or pull requests.
- Bound retries and retain an audit history.
- A failed or unavailable check is not considered passed.
- Do not automatically merge pull requests or deploy software. Human approval remains mandatory.

## Implementation roadmap

1. **Browser foundation:** refactor the static UI into maintainable HTML, CSS, and vanilla JavaScript modules.
2. **Local data layer:** define versioned task, run, agent-result, and audit records using Local Storage.
3. **Orchestration core:** implement explicit workflow states, agent contracts, quality gates, retry limits, and event history.
4. **GitHub adapter:** read repository context and issues, then create task branches and commits with explicit authorization.
5. **AI provider adapter:** connect configurable AI providers without coupling the orchestrator to one model vendor.
6. **Agent workflow:** implement developer, test, review, and security roles, with evidence attached to each result.
7. **Pull-request stage:** create a PR only after gates pass; keep merge and deployment human-controlled.

## Current status

The existing static site is published through GitHub Pages. The browser-only architecture above records the agreed direction. The orchestrator, Local Storage data model, GitHub authorization flow, and AI-powered agents are planned work and must not be represented as already implemented.


## Quality gates and testing

A green coverage report alone is not proof of correctness. Pull requests must pass three independent CI jobs: unit tests with 100% statement/branch/function/line coverage for the measured application module, real Chromium browser interaction tests (including desktop pointer and mobile touch behavior), and a dependency security audit. The browser regression suite reproduces the calculator swipe failure by ending the pointer/finger outside the display, and verifies calculation-history persistence after reload. See [docs/quality-gates.md](docs/quality-gates.md) for test-agent responsibilities and release rules.


## Application versioning

The published browser application exposes its semantic version in the About tab. The single source of truth is `docs/js/version.js`.

Every pull request that changes the application must increment the patch component by exactly one and include that change in the same PR (for example, `1.0.8` → `1.0.9`). The About tab reads the exported version constant; do not hard-code a second copy in the UI. A PR must not be merged with a stale or unchanged application version.
