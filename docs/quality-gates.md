# Quality gates and test strategy

A green line-coverage report is necessary, but it is not proof that a feature works for users. Software Factory therefore uses independent test layers.

## Required pull-request gates

1. **Unit tests and 100% coverage** — Vitest enforces 100% statements, branches, functions, and lines for the explicitly included application module. Coverage is a floor, not a correctness certificate.
2. **Real browser interaction tests** — Playwright runs the published HTML/JavaScript in Chromium. The calculator regression suite checks a desktop pointer swipe that ends outside the display, a vertical gesture, a complete calculation, history persistence after reload, and a real mobile touch swipe that ends outside the display.
3. **Dependency security audit** — `npm audit --audit-level=high` fails the workflow on high or critical dependency advisories.

All three jobs must pass for the workflow to be green. A skipped, cancelled, unavailable, or failed check is not a pass.

## Test-agent responsibilities

The test agent must derive tests from acceptance criteria and user-visible behavior, not merely mirror the developer's implementation. For each interactive feature, include:

- A normal successful path.
- Boundary and invalid-input cases.
- Input-device behavior where applicable (mouse, keyboard, touch).
- Focus, cancellation, and pointer movement outside the originating element where applicable.
- Persistence and reload behavior for stored data.
- A regression test reproducing the reported failure.

The test agent must review whether a test would fail if the reported bug were reintroduced. For the swipe regression, removing pointer capture must make the real-browser test fail.

## Review and release rules

- A code review and security review are separate from automated tests.
- Automated checks provide evidence; they do not prove the absence of all defects.
- Do not merge or deploy automatically. Human review and explicit approval remain required.
- Do not lower coverage thresholds or weaken assertions merely to obtain a green build.
- If a check fails or cannot run, report the failure and keep the PR unmerged.

## Scope

The current browser suite targets the calculator because it is the active regression. As more application features are added, add browser-level acceptance tests for each user-facing workflow rather than assuming this single suite validates the entire application.
