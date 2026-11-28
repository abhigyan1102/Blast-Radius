# BlastRadius progress

## Source review · 28 November 2026

- Workspace started on an unborn main branch with local skills and a lockfile. Official participant material was found in Downloads.
- Reviewed challenge book pp. 12–17 and all six workbook sheets. Copied the workbook byte-for-byte into data/ and recorded its SHA-256.
- Confirmed all five change types, all six rules, all workbook identifiers and references. The official validation key is separate. The precise event start time was unavailable in the book; milestone timestamps are local development observations.
- Stack is a FastAPI modular monolith with a React/Vite UI. In-memory, loopback-first. No additional services.
- Next: bootstrap dependencies and pass the core engine gate, then API, product UI, mitigation, evidence and evaluation. Finish with clean startup, browser QA, and demo evidence.

## Core engine

- Read-only workbook validation, immutable directed graph, separate exposure/reachability pass, maximum-bottleneck classification and deterministic explanations implemented in backend/app.
- `.venv/bin/python -m pytest -q backend/tests/test_engine.py` passed 23 tests. The suite checks 160 generated small graphs against an independent exhaustive oracle and repeats all 36 practice scenarios.
- CH013 yielded 22 downstream components (High 1, Degraded 15, Uncertain 6, Tier 0 downstream 6). Public data contains two cycle groups.
- Next: complete typed, loopback-first API and exports, then connect the frontend to live endpoints.

## Backend API and sandbox

- Added FastAPI metadata, topology, simulation, comparison, sandbox, telemetry, batch, and CSV/JSON export routes. The workbook validation and activation endpoints take a bounded raw XLSX payload. The recent-result cache is bounded per process.
- Full Python suite: 30 passed. TestClient verified typed errors, CORS, body limits, unseen scenarios, exports, batch results, and snapshot immutability. The installed Starlette version reports a TestClient transport deprecation warning.
- CH013 sandbox isolation of L008 reduces downstream exposure from 22 to 3 and Tier 0 downstream exposure from 6 to 0, assuming the relationship can be isolated. Softening confirmed hard edge L013 removes one High exposure.
- Installed frontend dependencies and created the lockfile. Generated six independent frontend references and a standalone hero illustration. Next: integrate the six frontend views and verify in a browser.

## Incremental publication handoff · 28 November 2026

- The user requested small, working GitHub milestones across chats. Published the CLI benchmark core in `blastradius/` on `bhanu-agrawal/InnoVedam:codex/blastradius-core`, based on the repository's existing main. The target already has a RippleGuard proposal, so the BlastRadius milestone uses its own directory.
- Published commits: `857a497` adds the workbook loader, deterministic engine, CLI and tests. `282d5fe` upgrades the Python setup. Verified remote HEAD `282d5fe337b2503f51d2da33ca5090fec9a62b69`.
- A clean environment passed all 25 core tests, verified practice CH013 and an arbitrary valid input, and reported no known vulnerabilities in the installed Python dependencies. The 36 released practice cases ran deterministically. The workbook has no answer key.
- The larger FastAPI and six-view React implementation remains available in this local workspace. The local app passed 32 Python tests, lint, TypeScript and the production bundle build. Five Chrome smoke tests passed before the final wording and comparison-scope edits. The development servers were stopped after verification.
- Next publication milestone: take only the minimal simulation API and endpoint tests from this workspace into the GitHub project under `blastradius/`. Hold the UI and remaining views for subsequent milestones.

## InsForge backend milestone · 28 November 2026

- Authenticated the InsForge CLI and linked the workspace to Blast Radius, project `f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a`. The CLI is pinned locally and the official InsForge and InsForge CLI skills are installed for this Codex project. The project connection file is Git-ignored.
- Deployed the Python FastAPI runtime and synthetic participant workbook as `blastradius-api` on default-size InsForge Custom Compute, with scale-to-zero. The image contains no InsForge keys. The deployment keeps the shared participant dataset fixed and exposes validation separately.
- Verified the hosted health and workspace endpoints, exact CH013 result parity excluding elapsed time, CSV download, and all 36 deterministic practice simulations. The dataset replacement endpoint returned 403 in hosted mode.
- Connected the frontend via `make dev-insforge` and a Git-ignored HTTPS origin setting. All five Chrome smoke tests passed against the hosted API. All 33 Python tests, frontend lint, type checking and build passed locally.
- The pinned CLI is development-only. npm reports inherited advisories in the current vendor CLI dependency tree. The deployed image uses only Python runtime dependencies.
- Setup and deployment commands are recorded in `docs/INSFORGE.md`. The GitHub publication remains at the earlier core milestone.

## Onboarding and repository workspace · 28 November 2026

- Applied gpt-taste and image-to-code: generated and analyzed six section/screen references, then built the public homepage, InsForge email signup/verification/login/reset, authenticated repository workspace, and account signout. Kept the benchmark simulator as a separately labeled public demonstration.
- Added live InsForge owner-scoped repository storage and deployed the authenticated `inspect-repository` function. Public URLs and private GitHub tokens are supported. Tokens are used for one inspection and not persisted; reports contain bounded static manifest inventory and infrastructure file signals.
- Fixed SDK origin routing after browser tests exposed path-prefix incompatibility. Added first-party auth proxying and server-confirmed logout. InsForge redirect allowlist now includes the precise local login/reset callbacks.
- Passed 34 Python tests, 10 repository/handler tests, frontend lint/typecheck/build and 10 Chrome smoke tests (5 real hosted benchmark, 5 mocked auth/repository workflows). Live checks read a public sample and private InnoVedam, rejected anonymous function access, and exercised invalid login and anonymous table denial. Do not equate mocked auth tests with real inbox verification or two-user RLS validation; those remain release checks.
- Current SDK has one known Zod advisory chain (three npm high entries); no compatible fix was available. See docs/WORKSPACE_AUTH.md for limits and docs/design/ONBOARDING.md for visual extraction.
- The user stopped further implementation and changed the publication target to abhigyan1102/Blast-Radius. Its origin/main matches the user-created local commit afdfea9, which captured initial work during this task. Publish the current verified follow-up changes there; no publication to InnoVedam in this milestone.

## Shared benchmark workspace · 28 November 2026

- Replaced the benchmark's separate header/footer shell with the same sidebar, brand, account, and signout controls as the repository dashboard. Both dashboard entry points now open the simulator directly. All six benchmark views retain their routes and functionality in the shared visual system.
- Improved simulator setup with CH013/CH001 practice shortcuts, an explicitly illustrative dependency diagram, restrained entrance motion, clear result metrics, and the existing interactive graph, evidence inspector, exports, and mitigation comparison. Mobile navigation uses scrollable section links. Dataset origin remains explicit: participant workbook, separate from connected repository reports.
- Read gpt-taste and image-to-code. Fresh image reference generation was attempted but failed because the tool reported revoked application network permission. Used the existing cream/charcoal/lime visual system and inspected actual browser screenshots; the fresh image-first step was not completed.
- Frontend lint, TypeScript and production build passed. All 11 Chrome checks passed across the initial run and targeted rerun; two initial hosted-workspace loading timeouts passed on rerun. Added signed-in dashboard/simulator/mitigation navigation coverage. Existing CH013 exposure, L008 mitigation, export, workbook validation, batch evaluation, and 320/390/1280px checks passed. Auth tests use mocked platform responses; benchmark calculations use the hosted engine. No engine or auth API changes.

## Additive master-brief frontend milestone · 28 November 2026

- Compared the supplied RippleGuard brief with actual FastAPI/InsForge contracts and documented support and blockers in `docs/FRONTEND_FEATURE_MATRIX.md`. Verified origin/kunal-dev is an ancestor of the current implementation; created local kunal-dev from the current HEAD without discarding changes.
- Added Engineering, Integrations, Changes and Impact report views using existing API data. These are purpose-specific views, not fabricated organization roles. Kept BlastRadius branding, the existing React/Vite structure, authentication, engine and dataset rules.
- Added shared session-only recent analysis state, command palette with page/component search, read-only account details, desktop sidebar collapse and optional Emerald Obsidian theme. Result state clears on reload or account change; only theme preference persists locally.
- Added minimap, expanded graph with keyboard focus return, declared edge inspection and original/variant exposure graphs. Added report evidence, assumptions/warnings, owner actions, print layout and existing exports. Practice catalog supports filters, sorting and pagination.
- Read gpt-taste and image-to-code and successfully generated/analyzed three fresh references. Reviewed actual engineering, integrations and report screenshots. See `docs/design/WORKSPACE_ADDITIONS.md` for design extraction and source references.
- Passed 17 Chrome browser tests in the final full run, 34 Python tests, frontend lint, TypeScript, production build and diff whitespace checks. Browser tests use real hosted benchmark responses and mocked auth/repository responses. Resolved a selector collision discovered during regression; CH013 remains 22 downstream and L008 isolation reduces it to 3. Checked new views at 320/768/1280/1440/1920px.
- No backend, migration, InsForge configuration or deployment changes. Existing SDK build warning and Python TestClient deprecation warning remain. Real RBAC, organization management, approvals/revisions, notifications/auditing, durable report history, business mappings and new discovery connectors remain blocked by absent backend contracts. No claim of complete enterprise functionality or zero defects.
- This milestone is local only; no remote push or merge was performed.

## Hackathon UI consolidation · 28 November 2026

- User requested removal of duplicate/low-value functionality and a simpler frontend. Removed Engineering (duplicate graph/metrics), Integrations (links to existing workflows plus unimplemented connector tiles), the redundant account dialog, horizontal benchmark tabs and the top utility strip. Existing engineering/integrations bookmarks resolve to Infrastructure/Workspace.
- Unified routes in a single sidebar with a mobile navigation disclosure. Retained search, theme and signout in the sidebar. Homepage simulator links now open the simulator directly.
- Reduced Dataset to actual diagnostics, provenance, distributions and workbook validation. Removed duplicate marketing hero/CTA, ownership browser, scrolling strength ribbon and associated styles. Consolidated owner action plans in Impact report; context-specific path recommendations remain in Simulator. Reports, evidence, simulation, mitigation, evaluation, authentication and repository inspection remain functional.
- Applied gpt-taste/image-to-code with a fresh simplified reference: exec-918d650c-d56d-43c1-9939-2ee51862d30a.png in the session generated-image directory. Extracted single-sidebar hierarchy, compact headings, cream/charcoal/lime palette and form/graph split. Reviewed actual simulator and dataset screenshots. No invented graph data used.
- 19 Chrome browser tests passed, including old-link compatibility, mobile menu, workbook validation, CH013 results, L008 mitigation, exports, report retention and logout clearing. Lint, TypeScript and production build passed. Authentication checks use mocked platform responses; benchmark tests use the hosted engine. No backend, migrations, credentials or dataset modifications. No remote push.

## Public InsForge deployment · 28 November 2026

- InsForge frontend hosting rejected the source upload. Deployed the verified Vite bundle and FastAPI app together on the existing `blastradius-api` InsForge Custom Compute service. The [public app](https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev) serves the benchmark and proxies auth and repository requests on the same origin.
- Added the production login and reset callbacks to the InsForge allowlist. Updated the proxy to validate the public HTTPS origin behind TLS termination. Recorded the deployment procedure in `docs/INSFORGE.md`.
- Passed 35 Python tests, frontend lint and production build, and 19 Chrome smoke tests against the public app. Verified the live benchmark and auth config endpoints, plus 401 responses for invalid login and anonymous repository inspection. Signed-in browser flows used mocked sessions.

## GitHub README refresh · 28 November 2026

- Reorganized the README around the live demo, local setup, and engineering references. Added Mermaid deployment, simulation, and workbook diagrams, plus API and repository storage schemas. Rendered all three diagrams in Chrome and verified the documented CH013 baseline and L008 mitigation against the live API.

## Color-only palette preview · 28 November 2026

- Applied the user's supplied emerald/obsidian palette to the existing workspace theme, with porcelain/mint accents in the light homepage and workspace. Preserved layout, typography, navigation, authentication, simulator behavior and dataset. Source edits are limited to CSS colors and SVG color bindings.
- Fixed dark-mode contrast in controls, graph nodes and risk badges, chart labels/tooltips, notices, repository forms, search dialog and focus indicators. Used lighter control outlines than decorative dividers so input boundaries remain visible. Kept root, high, degraded and uncertain risk meanings distinct.
- Used gpt-taste and image-to-code guidance within the user's color-only constraint. Reviewed actual Chrome screenshots of the homepage, light/dark dataset, simulator and mocked signed-in workspace, including mobile. The supplied palette took precedence over the earlier generated reference; no layout redesign.
- Frontend lint, typecheck and build passed. All 19 existing Chrome regression tests passed against the local preview with hosted benchmark responses and mocked authentication. A new rendered-color regression passed after correcting Recharts' inline axis colors; sampled simulator controls, graph/risk labels, chart ticks and search text meet 4.5:1. This is targeted contrast coverage, not a full accessibility audit.
- Local preview only. No GitHub push, deployment, backend configuration or credential changes. Awaiting the user's visual decision before publication.

## Homepage theme control · 28 November 2026

- Added a labeled sun/moon button beside the homepage login link. Extracted the existing saved-theme behavior into a shared hook so homepage and workspace use the same preference, including the existing fallback when browser storage is unavailable.
- Applied the established emerald/obsidian palette to all homepage sections, buttons, illustrations and footer. Preserved content, layout, GSAP behavior and product workflows. Used gpt-taste/image-to-code guidance within the existing precise design system; no new image generation or redesign was needed.
- Reviewed desktop and 320px screenshots. Lint, typecheck and build passed; 11 targeted browser tests passed, covering theme persistence across routes/reloads, keyboard activation, 320/390/768/1440px widths, sampled 4.5:1 text contrast, blocked preference storage, and mocked onboarding with hosted benchmark flows.
- Local only; no push or deployment.

## Social sign-in and navigation motion · 28 November 2026

- Added GitHub and Google buttons to login and signup using the providers advertised by InsForge. The browser SDK uses PKCE with the existing approved `/#login` return URL. The production gateway allows only the two provider starts and the code exchange through its existing origin, size and cookie controls.
- InsForge already served both provider authorization URLs using Shared Keys. Added instructions for optional project-owned OAuth credentials in `docs/INSFORGE.md`. A real provider consent and account sign-in requires the user’s account. Automated browser flows use simulated consent and exchange responses.
- Used a generated sign-in reference for provider button and divider placement, then reviewed desktop and 320px browser renders. Kept the established layout and added short entrance fades and interaction feedback with reduced-motion support.
- Local validation: frontend lint, typecheck and build passed; 36 Python tests passed. All 28 browser checks passed (27 in the full run, plus the corrected recovery-test selector on targeted rerun), covering PKCE, cancellation, failed provider starts, expired returns, mobile/keyboard access, reduced motion, email auth, contrast and benchmark flows. Reviewed desktop and 320px login screenshots.
- Verified live localhost provider starts: GitHub and Google authorization pages are reached through the existing InsForge configuration. No real account consent/session was completed; successful exchanges in regression tests are mocked. GitHub Shared Keys callback was confirmed as `https://api.insforge.dev/auth/v1/shared/callback`.
- Added brief route fades to auth, dashboard and benchmark pages, softened the homepage entrance, and retained simulator state and existing GSAP result animations. Reduced-motion preferences disable entrances and smooth anchor scrolling.
- The release uses the existing InsForge Shared Keys setup and the hosted `/#login` return URL. The frontend and same-origin auth gateway ship together on InsForge Compute.

### Snorlax navigation guide

- Added an 88 px draggable Snorlax guide with pointer and keyboard positioning. It answers navigation questions locally and links to the site's existing screens.
- Frontend production build (including TypeScript) and ESLint passed. OpenAI Codex assisted with implementation and validation.

- Added friendly greetings and server-side Gemini navigation replies with local fallback. OpenAI Codex assisted. Validation passed for 39 backend tests, including a mocked Gemini response, plus frontend lint and production build. A live provider check requires a replacement server secret.
