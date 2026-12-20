# Quality gates and test strategy

A green line-coverage report is necessary, but it is not proof that a feature works for users. Software Factory therefore uses independent test layers.

## Required pull-request gates

1. **Unit tests and 100% coverage** — Vitest enforces 100% statements, branches, functions, and lines for the explicitly included application module. Coverage is a floor, not a correctness certificate.
2. **Real browser interaction tests** — Playwright runs the published HTML/JavaScript in Chromium. The calculator regression suite checks a desktop pointer swipe that ends outside the display, a vertical gesture, a complete calculation, history persistence after reload, and a real mobile touch swipe that ends outside the display.
3. **Dependency security audit** — `npm audit --audit-level=high` fails the workflow on high or critical dependency advisories.
4. **Pages deployment readiness** — Every pull request that changes the published site or its Pages workflow must verify the live entry point, version module, About navigation, and successfully build/upload the exact `docs/` artifact that the production Pages workflow will publish.

All required checks must pass for the workflow to be green. A skipped, cancelled, unavailable, or failed check is not a pass.

## Production deployment is a separate release gate

The Pages readiness check runs before merge and proves that the PR can produce a deployable artifact. GitHub Pages production deployment runs after changes reach `main`; it cannot truthfully be represented as a pre-merge check without publishing unmerged code to the production URL.

A release is **not complete** until the post-merge `Deploy static app to GitHub Pages` workflow reports success and the published URL serves the expected version. If deployment fails, rerun or repair it and verify the live site before reporting completion. A successful merge alone is never a successful release.

For repository administrators: make `Pages deployment readiness` a required status check in the `main` branch protection/ruleset, alongside the unit, browser, and security checks. This workflow file creates the check but cannot, by itself, make GitHub block merges; that is controlled by repository rules.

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
- Do not report a release as complete until the production Pages deployment succeeds and the live URL is verified.

## Scope

The current browser suite targets the calculator because it is the active regression. As more application features are added, add browser-level acceptance tests for each user-facing workflow rather than assuming this single suite validates the entire application.
