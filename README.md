# BlastRadius

**Know what breaks before you ship.**

BlastRadius is a local engineering workspace for INNOVEDAM 2026 PS-04, Before It Breaks. It simulates changes to a dependency graph and shows which components are exposed, how the change reaches them, and where evidence needs verification before rollout.

## Run locally on macOS

Use Python 3.12 and Node.js 22.12 or later. Install prerequisites with Homebrew if needed. Dependency installation requires network access.

```bash
brew install python@3.12 node@22
export PATH="$(brew --prefix node@22)/bin:$PATH"
```

```bash
make setup
make dev
```

Open [BlastRadius](http://127.0.0.1:5173). The backend listens on [127.0.0.1:8000](http://127.0.0.1:8000/api/health). To run the built app through a single process, stop the dev servers, run `make build`, then `make api`, and open [127.0.0.1:8000](http://127.0.0.1:8000). The workbook, fonts and artwork are local. The product and raw [OpenAPI schema](http://127.0.0.1:8000/api/openapi.json) work offline after setup. The interactive Swagger page uses its default CDN assets.

For the hosted InsForge backend, see [InsForge setup](docs/INSFORGE.md) and start the frontend with `make dev-insforge`.

```bash
make test      # pytest, ESLint, TypeScript
make build     # production bundles
make evaluate  # released practice inputs and measured timings
make smoke     # use Google Chrome with make dev running
```

An existing Chromium distribution can be selected through `BLASTRADIUS_BROWSER`. The Playwright tests default to Chrome, with `BLASTRADIUS_BASE_URL=http://127.0.0.1:8000 make smoke` available for the built app.

## Product

| View | Workflow |
| --- | --- |
| Dataset | Inspect workbook validation, breakdowns and provenance. Validate and optionally activate a compatible XLSX snapshot. |
| Infrastructure Explorer | Search and filter a directed graph, inspect providers and consumers, and focus a neighborhood or cycle group. |
| Change Simulator | Load a practice case or enter any valid component and change type. Open the strongest-risk path, review telemetry, and export a root-inclusive CSV or JSON result. |
| Mitigation Lab | Recompute a scenario with isolated edges, assumed soft fallbacks, proposed relationships, updated provenance, or backward compatibility. Compare with an independent alternate scenario and rank individual edits. |
| Evidence Explorer | Compare declared dependency provenance with historical calls, statuses, timeouts, and latency per pair. |
| Evaluation | Run the released practice set or import up to 100 unseen CSV or JSON records. Inspect and export component–risk pairs or see per-record validation failures. |

Evaluation imports accept CSV headers `component_id,change_type,urgency,description` or a JSON array of objects using those fields. The last two fields are optional. Use the participant component IDs and the change types listed below. Export links for simulator results use a bounded recent-results cache.

## Data and algorithm

The included participant workbook, `data/PS04_Before_It_Breaks.xlsx`, contains the Readme, Components, Dependencies, Telemetry, Changes and Rules sheets. It has 60 components, 107 dependencies, 600 telemetry observations and 36 practice changes. Data is fictional. Import uses openpyxl's read-only streaming interface so record validation preserves workbook types, formula detection and source rows. Compatible imports keep the participant Rules sheet and required headers.

The engine follows R1–R6. It traverses provider → consumer, filters incompatible contracts only at the first hop, classifies traversed edges by strength and provenance, and chooses the path with the strongest weakest link. The root is High and included in exports. Root re-entry is cut to preserve the contract gate. A separate reachability pass tracks minimum hops and direct and indirect exposure.

- **Unavailable** considers all first-hop contracts.
- **API incompatible** considers API.
- **Schema incompatible** considers Data.
- **Event incompatible** considers Event.
- **Auth incompatible** considers Auth.

FastAPI, Pydantic, NetworkX, Python's `heapq`, and openpyxl implement workbook ingest, cycle groups, deterministic scoring and typed REST. React, Vite, TypeScript, Tailwind CSS, React Flow, Recharts, Lucide, Geist Variable and GSAP implement the browser workspace. See [architecture](docs/ARCHITECTURE.md), [dataset analysis](docs/DATASET_ANALYSIS.md), [algorithm](docs/ALGORITHM.md), [assumptions](docs/ASSUMPTIONS.md), [API](docs/API.md), [evaluation](docs/EVALUATION.md), and [demo script](docs/DEMO_SCRIPT.md).

## Evaluation and limitations

The released run completed all 36 cases and repeated all 36 deterministically. An independent exhaustive solver checks fixture graphs. The workbook supplies no answer key, so the practice run provides no accuracy estimate. See the evaluation report for test counts, timing and representative cases.

Risk reflects declared or sandboxed relationships and can change if the source is incomplete. Telemetry is historical context. The repository workspace uses InsForge authentication and owner-scoped saved inspections. The participant benchmark remains public; recent simulation results are held in browser memory and a bounded backend cache, not durable report storage. Active imports and cached results last until backend restart. Future work includes evidence freshness, topology version history, access control for shared deployments and a larger topology performance envelope.

## Contributions and disclosure

- **Abhigyan Singh** supplied the product and hackathon brief and directed the build and frontend workflow.
- **OpenAI Codex** assisted with repository implementation, graph algorithms, API, frontend, tests, and documentation. ImageGen produced interface references and the server illustration. The `gpt-taste` and `image-to-code` skills informed the frontend.
- The official INNOVEDAM participant workbook and Rules are the data and benchmark specification. Dependencies are recorded in `backend/requirements.txt` and `frontend/package-lock.json`. No application data is sent to an LLM.
- Additional individual team roles were not provided. Record actual team contributions in this section before submitting.


## Submission checklist

- Verify the participant workbook is present and that the app starts from a clean checkout.
- Include the local history, architecture, evaluation evidence, and tool disclosures.
- Verify the eight-minute flow and the backup loopback demo before judging.
- Confirm individual team contributions and use the organizer's submission route.

## Additive frontend workspace

The benchmark uses one sidebar with Simulator, Infrastructure, Mitigation and Impact report, plus Evidence, Practice cases, Dataset and Evaluation. Repository connection remains in Workspace. Use Ctrl/Command K to find pages or loaded components. The sidebar can collapse on desktop, and the theme button switches between light and Emerald Obsidian dark mode. Expand a graph for inspection, toggle its minimap, or select an edge to read its declaration.

Run a simulation, open Impact report, inspect owner actions and evidence, then compare mitigation graphs. Up to 20 recent responses remain available during the browser session; reload and account changes clear them. CSV/JSON exports use the backend's recent-result cache and may expire. Print creates a browser-printable report; it does not save an approval.

See [feature/API comparison](docs/FRONTEND_FEATURE_MATRIX.md) for exact supported contracts and missing backend capabilities, and [design and interaction notes](docs/design/WORKSPACE_ADDITIONS.md) for editable frontend modules. The workspace does not grant organization roles. Approvals, invitations, notifications and business-operation mapping still require backend support.
