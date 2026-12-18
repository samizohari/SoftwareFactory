# Software Factory

## Purpose

Software Factory is a GitHub-first, multi-agent software development system. It takes a GitHub issue, turns its requirements into an implementation plan, develops the feature, validates it, and opens a pull request for human review.

The initial pilot focuses on one repository and one issue at a time. The first milestone is a safe, observable workflow—not unrestricted autonomous development.

## Core principles

- **Issue-driven:** Every task starts from a GitHub issue and its acceptance criteria.
- **Specialized agents:** Each agent has a clear responsibility and bounded tools.
- **Shared context:** Agents use a common task record containing the issue, plan, code changes, test results, review findings, and audit history.
- **Quality gates:** Work cannot advance while required tests, code review, or security checks are failing.
- **Retry and correction loop:** Findings are routed to the responsible agent, corrected, and checked again.
- **Human control:** The system creates pull requests but does not merge them or deploy automatically.
- **Least privilege:** Agents receive only the repository permissions needed for their task; all actions are logged.

## Agent roles

1. **Issue Agent** — Reads the GitHub issue, extracts requirements and acceptance criteria, identifies ambiguity, and prepares a task brief.
2. **Orchestrator / Project Manager Agent** — Owns workflow state, breaks work into tasks, assigns agents, enforces dependencies and quality gates, and manages retries.
3. **Developer Agent** — Inspects the relevant code and implements the feature on an isolated working branch.
4. **Test Agent** — Creates or updates automated tests, runs the relevant test suite, and reports failures with reproducible details.
5. **Code Review Agent** — Reviews the diff for correctness, maintainability, regressions, and alignment with the issue.
6. **Security Agent** — Checks changed code and dependencies for security weaknesses, unsafe patterns, and exposed secrets.
7. **Pull Request Agent** — Prepares the final summary and opens a pull request only after all required gates pass.
8. **Repository / Release Agent** — Performs explicitly authorized repository operations. In the pilot, it may push the task branch and create the pull request; it must not merge or deploy.

## End-to-end workflow

```mermaid
flowchart TD
    A[GitHub issue] --> B[Issue Agent: clarify requirements]
    B --> C[Orchestrator: plan and assign]
    C --> D[Developer Agent: implement]
    D --> E[Test Agent: write and run tests]
    E --> F[Code Review Agent]
    F --> G[Security Agent]
    G --> H{All quality gates pass?}
    H -- No: test failure --> D
    H -- No: review findings --> D
    H -- No: security findings --> D
    H -- Yes --> I[Pull Request Agent]
    I --> J[Open GitHub pull request]
    J --> K[Human review and decision]
    K -. changes requested .-> D
    K --> L[Human-controlled merge]
```

## Failure handling and retry loop

- Every agent returns a structured result: status, work performed, evidence, findings, and recommended next action.
- A failed test is sent to the Developer Agent with the failing test output.
- Code review findings are sent to the Developer Agent with file and line references where available.
- Security findings are prioritized by severity and sent for remediation. Critical or high-severity findings block the pull request.
- After a correction, the orchestrator reruns the affected checks and then the full required validation suite.
- The orchestrator tracks retry count and prevents infinite loops. After a configurable retry limit, it stops and requests human intervention.
- Agents must not silently waive a failed check or mark an unresolved finding as passed.

## Quality gates

A pull request can be created only when:

- The implementation addresses the issue's acceptance criteria.
- Required automated tests pass.
- Code review has no unresolved blocking findings.
- Security checks have no unresolved blocking findings.
- The final diff and test evidence are attached to the task record.

If a gate cannot run, its status is **not verified**, not passed. The workflow must stop or request human direction.

## GitHub and repository safety

- GitHub is the first supported repository platform.
- Each task uses a dedicated branch; the default branch is not used for agent development.
- Start with read access for discovery and narrowly scoped write access for branch and pull-request creation.
- Never expose tokens, credentials, or secrets in prompts, logs, commits, or pull requests.
- Do not force-push, modify repository settings, merge pull requests, or deploy without explicit human authorization.
- Record the issue number, branch, commit identifiers, agent outputs, check results, and pull-request URL for traceability.

## Initial implementation roadmap

1. **GitHub pilot:** Read one issue and repository context; produce a structured task brief.
2. **Orchestration:** Add workflow state, agent assignments, timeouts, retries, and audit logs.
3. **Development:** Run the Developer Agent in an isolated environment and create a task branch.
4. **Validation:** Add test, code-review, and security agents as independent quality gates.
5. **Pull request:** Generate a clear PR description with issue link, implementation summary, test evidence, and remaining risks.
6. **Hardening:** Add permission boundaries, observability, concurrency controls, and human approval policies.

## Initial scope

The first repository commit contains this project specification only. No application code, autonomous merge, or deployment is included in this milestone.
