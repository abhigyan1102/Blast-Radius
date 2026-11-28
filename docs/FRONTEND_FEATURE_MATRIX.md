# Master frontend requirements: comparison and integration matrix

> Current cleanup: Engineering and Integrations screens were removed as redundant. Infrastructure owns graph exploration; Workspace owns repository connection; Dataset owns workbook validation. One sidebar replaces duplicate tabs and the top utility bar. Recent analyses remain in the report selector. The account-only dialog, planned connector UI, dataset marketing sections and duplicate simulator owner-action list were removed. The audit below records the earlier milestone; backend gaps remain unchanged.

Audit: 28 November 2026. Source: supplied RippleGuard master frontend brief. Existing product remains BlastRadius. Preserve the React/Vite architecture, InsForge authentication, immutable participant dataset, and Python scoring engine. No backend/schema changes are authorized in this milestone. No visual reference image accompanied this brief; retain the established design and add an optional token-based dark workspace theme.

## Verified contracts and feature comparison

| Requirement | Actual contract / access | Existing coverage | Additive work / limitation |
| --- | --- | --- | --- |
| Login, signup, verification, reset, session, logout | InsForge SDK through `/api/auth/*`; existing session and CSRF handling | Implemented; prior mocked browser tests and user-reported real login | Preserve; profile displays current session, no invented roles |
| Repository integration and saved reports | POST `/functions/inspect-repository`, SDK records API `/api/database/records/repository_inspections`; authenticated owner-only RLS | Public/private read-only inspections, retry, delete confirmation, saved commit reports | Integration catalog links to existing flow; no background sync or runtime topology discovery |
| Dataset / engineering overview | GET `/api/workspace`; public benchmark; WorkspaceData contains topology, summary, practices, activation flag | Dataset diagnostics, counts, distributions | Graph-first engineering view and common navigation |
| Graph exploration | GET `/api/workspace` → topology; component and dependency types in `src/types.ts` | Zoom/pan/fit, nodes, filters, neighbors, cycles, strongest paths | Minimap, expanded graph, selected-edge metadata |
| Change monitor | GET `/api/workspace` → practices; equivalent GET `/api/changes` | Practice dropdown and evaluation | Searchable paginated practice catalog; these are released scenarios, not real PR proposals |
| Simulation | POST `/api/simulations`; Scenario → Simulation; public | Five backend change types, risk, paths, actions, telemetry, reset/rerun | Preserve calculation; shared in-memory recent results and consolidated impact report |
| Comparisons | POST `/api/simulations/compare` `{before,after}`; POST `/api/simulations/mitigate` `{scenario,edits}` → Comparison | Recomputed metrics, changed edges, risk delta, action ranking | Baseline/variant graphs from returned results; no browser risk algorithm |
| Evidence / uncertainty | GET `/api/telemetry?dataset_version=...`; simulation explanations, warnings, assumptions | Pair evidence, gaps, strongest-path explanations | Surface warnings and assumptions in report; never invent confidence scores |
| Reports | GET `/api/simulations/{id}` and `/export?format=csv|json`; public bounded cache | CSV/JSON result downloads | Report view, print, owner actions, session-only recent results; cached lookup may expire |
| Manual artifacts | POST `/api/topology/validate`, raw XLSX; import activation only when backend permits | Validation and local-only activation | Catalog directs to existing validator; JSON/CSV inputs remain scenarios, not topology |
| Batch evaluation | POST `/api/simulations/batch`; `{practice,scenarios}` → Batch | Imports, per-row errors, deterministic repeats, exports | Preserve |
| Shared shell | Frontend only | Sidebar, breadcrumbs, account, responsive views | Central navigation, collapse, command palette, theme preference, account dialog |
| Three role dashboards | No role claims or permission API available | No organization RBAC | Purpose-specific integrations/engineering/review views, explicitly not privileged roles; server RBAC blocked |
| Workspace/environment selection | No tenant workspace/environment resources | Personal repository storage + one public dataset | No fake selectors or access boundaries |
| User directory/invites/permissions/admin settings | No application API or RBAC policy | Missing | Backend support required; no user-management mutations |
| Approval/revision/comments/notifications/audit | No proposal, review, notification, or audit resources | Missing | Backend versioned proposal/review model, authorization and events required; no pretend approvals |
| Business impact / revenue / trends | No business operation mappings or durable analysis history | Technical owner/domain data only | Review summarizes technical exposure by owner; no revenue, failure probability or historical charts |
| PRs, SQL/OpenAPI/Compose ingestion, cloud connectors | Inspector records file-presence signals only | Not parsed into service topology | Parser and provenance contracts required; planned catalog entries clearly unavailable |
| Component add/remove/rename/configuration operations | Only five Scenario change types and supported Edit variants | Unavailability and incompatibility modeling; edge sandbox | Do not add unsupported operations or infer actual code modifications |
| AI architecture assistant | No app-specific assistant endpoint | Missing | No fabricated answers or browser secrets |
| Analysis cancellation / background scans | Synchronous request endpoints, no job/cancel API | Busy indicators | Cannot claim server cancellation/progress percentages |

## Test plan and delivery boundaries

- Keep existing CH013 → 22 downstream, L008 isolation → 3 downstream, batch, evidence, export and authentication checks.
- Add browser checks for catalog selection, session report reuse, real backend report details, graph expansion/minimap/edge inspection, command palette keyboard behavior, themes, and narrow layouts.
- Run lint, TypeScript, production build, and relevant browser tests. Read-only backend parity tests confirm no engine edits.
- No new production users, invitations, approvals, database schema changes, deployments, or remote push in this milestone.
- Remote `kunal-dev` was verified as an ancestor of the current code (16 commits behind). Local `kunal-dev` starts from the current verified HEAD to retain the existing work. No force operations or teammate overwrites.

## Implemented in this milestone

- Engineering overview, integration catalog and decision-oriented impact report are live-data views. They are not role-gated admin/developer/manager dashboards; organization RBAC remains missing.
- Added searchable/filterable/sortable/paginated practice catalog. Existing scenario model remains unchanged.
- Shared in-memory result context survives navigation to repositories and back, clears on account changes/logout and reload, and filters results by dataset fingerprint. Browser receipt timestamps are explicitly labeled, not represented as server analysis timestamps.
- Added report summary, technical owner distribution, strongest-path evidence, engine warnings/assumptions, preventive actions, print and existing CSV/JSON exports.
- Added minimap, expanded graph, selectable edge metadata, keyboard close/focus return, and original/variant exposure graphs.
- Added centralized route/connector configuration, command palette, read-only account dialog, collapsible desktop sidebar and optional dark theme.
- Remaining unmet requirements: real organization RBAC and three authorized role dashboards; workspace/environment management; user invitations; persistent versioned proposals/reviews/comments; notifications/auditing; actual business-operation mapping; runtime repository topology; new artifact/cloud parsers; AI assistant; server cancellation; durable report history/share URLs; fully centralized legacy styles and full accessibility audit. None is represented as working.
