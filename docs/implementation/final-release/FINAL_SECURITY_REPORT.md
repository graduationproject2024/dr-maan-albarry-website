# Final security report

Purpose: what was checked for security in this release and what was not.
Status: Diff checks done. All scanners passed on PR 17 (f75727f, 2026-12-26).

## Checks I ran on the diff (a73d6fc..HEAD)

| Check | Command | Result |
|---|---|---|
| Dependencies changed | `git diff a73d6fc..HEAD -- package.json package-lock.json` | `package.json`: one line, the `test:gate` script. `package-lock.json`: no changes. No new dependency |
| New network calls | Search of the added lines in `src`, `scripts`, `tests` for `fetch(`, `XMLHttpRequest`, `sendBeacon`, `http(s)://` | No new runtime endpoint found. Matches were in test and screenshot scripts: `localhost` URLs, a Playwright `route.fetch()`, and `wa.me/<clinic number>` link checks |
| Telemetry | Same search | None added |

Limit: this was a text search of the diff, not a manual review of every changed line. No scanner was run by me.

## Automated scanners (defined in the workflows)

| Scanner | Workflow | Runs |
|---|---|---|
| CodeQL (JavaScript) | `security.yml` | Pull requests, weekly (Mondays 04:00 UTC), manual |
| Semgrep | `security.yml` | Same |
| Gitleaks (full history, redacted) | `security.yml` | Same |
| OSV-Scanner and npm audit | `security.yml` | Same |
| OWASP ZAP baseline (passive, local build) | `security.yml` | Same |
| Production dependency audit (`npm audit --omit=dev --audit-level=high`) | `verify.yml` | Every PR and deploy |
| Security journey tests `tests/journeys/security.spec.js` | In `test:gate` | Every PR and deploy |

Results on PR 17 at f75727f (2026-12-26): CodeQL, Semgrep, Gitleaks, OSV-Scanner with npm audit, and OWASP ZAP all passed. Earlier triage: [doc 15](../phase-2-final-closure/15_SECURITY_RESULTS.md).

## Privacy checks

| Check | Status |
|---|---|
| photo-16 and photo-17 absent from the repo and build | Absent by file name in the source and the build (test in the deploy gate). Live site, 2026-12-26: no page refers to them and the expected file names return 404 |
| No personal data in these handover documents | Checked by reading while writing |

## Open

- Trello card #2 (security) stays open.
