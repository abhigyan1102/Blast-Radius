<h1 align="center">BlastRadius</h1>

<p align="center"><strong>See what a change could affect before you ship it.</strong></p>

<p align="center">
  <a href="https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev">Live app</a>
  · <a href="https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/#simulator">Simulator</a>
  · <a href="https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/docs">API docs</a>
  · <a href="#run-locally">Run locally</a>
</p>

BlastRadius is an infrastructure impact-analysis workspace for **INNOVEDAM 2026 PS-04: Before It Breaks**. It models a proposed change through a dependency graph, explains which downstream components may be exposed, and lets you compare mitigation assumptions before rollout.

> Results describe a deterministic model of the supplied topology and evidence. They are not a production safety guarantee.

## See the graph

The neighborhood below is from the included workbook, centered on **S006 (`identity-queue`)**. Arrows follow dependency direction: **provider → consumer**. Select a node in the app to inspect its details, providers, consumers, and evidence.

```mermaid
flowchart LR
    subgraph Graph["Dependency neighborhood · provider → consumer"]
        direction TB
        S006["S006 · identity-queue<br/>SELECTED · Queue"]
        S001["S001 · identity-gateway"]
        S007["S007 · identity-adapter"]
        S008["S008 · identity-scheduler"]
        S009["S009 · identity-reporting"]
        S011["S011"]
        S017["S017"]

        S006 -->|"L002 · Data · Soft · Observed"| S001
        S006 -->|"L008 · Event · Soft · Confirmed"| S007
        S006 -->|"L011 · Data · Hard · Inferred"| S008
        S006 -->|"L013 · Data · Hard · Confirmed"| S009
        S007 -->|"L015 · API · Hard · Confirmed"| S009
        S007 -->|"L018 · API · Hard · Observed"| S011
        S007 -->|"L029 · API · Hard · Observed"| S017
    end

    subgraph Details["Selected component"]
        direction TB
        Name["identity-queue"]
        Domain["Domain: Identity"]
        Type["Type: Queue"]
        Criticality["Criticality: Tier 2"]
        Owner["Owner: Team A"]
        Connections["Providers: 0<br/>Consumers: 4"]
    end
```

### CH013 benchmark example

Run practice change **CH013** against `S006`. Then isolate `L008` in the Mitigation Lab to compare the baseline with a request-local variant.

| Metric | Baseline | `L008` isolated |
| --- | ---: | ---: |
| Downstream exposure | 22 | 3 |
| Baseline risk breakdown | 1 High · 15 Degraded · 6 Uncertain | Recomputed |
| Downstream Tier 0 exposure | 6 | 0 |

These are modeled results under the assumption that `L008` can be isolated. The changed root is reported separately from downstream totals.

## How a simulation works

```mermaid
flowchart LR
    Input["Practice case<br/>or custom change"] --> Validate["Validate component<br/>and change type"]
    Validate --> Gate["Filter eligible<br/>first-hop contracts"]
    Gate --> Traverse["Traverse provider<br/>to consumer"]
    Traverse --> Risk["Find strongest path<br/>by weakest edge"]
    Traverse --> Hops["Compute reachability<br/>and minimum hops"]
    Risk --> Explain["Attach evidence<br/>and owner actions"]
    Hops --> Explain
    Explain --> Result["Impact report<br/>and exports"]
    Result --> Decision{"Test mitigation?"}
    Decision -->|Yes| Sandbox["Copy topology<br/>for this request"]
    Sandbox --> Recompute["Rerun and compare<br/>baseline vs variant"]
    Decision -->|No| Done["Review or evaluate"]
```

### Contract gate and risk

| Change type | First-hop contracts considered |
| --- | --- |
| `Unavailable` | All declared contracts |
| `API incompatible` | API |
| `Schema incompatible` | Data |
| `Event incompatible` | Event |
| `Auth incompatible` | Auth |

After the first hop, any contract type can carry exposure. Edge risk is **High** for Hard with Confirmed or Observed evidence, **Degraded** for Soft with Confirmed or Observed evidence, and **Uncertain** for Unknown strength, Inferred evidence, or an unsupported classification. A path takes its weakest edge; a component takes its strongest available path. The root is High.

Risk ranking is `High > Degraded > Uncertain > Unexposed`. Minimum-hop reachability is calculated separately from strongest-risk paths. Root re-entry is excluded so a cycle cannot bypass the first-hop contract gate.

## Mitigation sandbox

```mermaid
flowchart LR
    Base["Immutable baseline graph"] --> Copy["Request-local copy"]
    Copy --> Edit{"Selected edit"}
    Edit --> Isolate["Isolate edge"]
    Edit --> Soften["Model Hard → Soft"]
    Edit --> Evidence["Change evidence assumption"]
    Edit --> Fallback["Add proposed dependency"]
    Edit --> Compatible["Assume backward compatibility"]
    Isolate --> Variant["Build variant graph"]
    Soften --> Variant
    Evidence --> Variant
    Fallback --> Variant
    Compatible --> Variant
    Variant --> Simulate["Rerun simulator"]
    Base --> Compare["Compare risk and edges"]
    Simulate --> Compare
```

Supported edits are `isolate`, `soften`, `evidence`, `add`, and `compatible`. Proposed relationships and evidence changes are explicit assumptions; they do not modify the source workbook. Backward compatibility cannot mitigate an `Unavailable` change.

## What’s included

- **Infrastructure:** search components, inspect relationships, and explore graph neighborhoods and cycle groups.
- **Simulator and impact report:** run a practice or custom scenario, inspect risk paths and evidence, and export CSV or JSON.
- **Mitigation Lab:** compare isolated, softened, proposed, or evidence-adjusted variants.
- **Evidence Explorer:** review historical calls, statuses, and latency beside declared relationships.
- **Evaluation:** run all 36 practice cases or submit up to 100 JSON/CSV scenarios.
- **Dataset:** review workbook provenance and validate compatible XLSX snapshots.
- **Repository Workspace:** inspect public or authorized private GitHub repositories and save owner-scoped reports through InsForge.

The benchmark workbook contains **60 components, 107 dependencies, 600 telemetry observations, and 36 practice changes**. The participant dataset is fictional and includes no official answer key.

## Architecture

```mermaid
flowchart LR
    Browser["React + Vite workspace"] -->|"JSON API"| API["FastAPI"]
    API --> Data["Validated workbook"]
    Data --> Graph["Immutable dependency graph"]
    Graph --> Engine["Deterministic simulator"]
    API --> Sandbox["Request-local mitigation"]
    Graph --> Sandbox
    Sandbox --> Engine
    Engine --> Cache["24-result in-memory cache"]
    API --> Platform["InsForge proxy"]
    Platform --> Auth["Email authentication"]
    Platform --> Reports["Owner-scoped reports"]
    Platform --> Inspector["Repository inspector"]
    Inspector --> GitHub["GitHub API"]
```

The local benchmark works offline after setup. The hosted app uses a fixed workbook. Local deployments can validate and activate an in-memory workbook snapshot; rejected imports leave the active snapshot unchanged.

## Run locally

**Requirements:** Python 3.12, Node.js 22.12+, npm, and Make.

```bash
git clone https://github.com/eshanthh/Blast-Radius.git
cd Blast-Radius
make setup
make dev
```

Open the UI at [127.0.0.1:5173](http://127.0.0.1:5173). The API runs at [127.0.0.1:8000](http://127.0.0.1:8000); health is available at `/api/health`, interactive docs at `/api/docs`.

| Command | Purpose |
| --- | --- |
| `make setup` | Create Python environment and install Python/Node dependencies |
| `make dev` | Start the API and frontend |
| `make test` | Run Python tests, ESLint, and TypeScript checks |
| `make build` | Build the production frontend |
| `make evaluate` | Run the released practice benchmark |
| `make smoke` | Run Playwright browser tests; start the app first |

To serve the built app and API from port 8000, run `make build`, then `make api`.

## API example

`POST /api/simulations` accepts `component_id` and `change_type`. `urgency` defaults to `Planned`; `description` is optional.

```bash
curl -fsS http://127.0.0.1:8000/api/simulations \
  -H 'Content-Type: application/json' \
  -d '{"component_id":"S006","change_type":"Unavailable","urgency":"Planned"}'
```

Useful routes: `GET /api/health`, `GET /api/workspace`, `GET /api/components`, `GET /api/topology`, `GET /api/telemetry`, `POST /api/simulations/mitigate`, `POST /api/simulations/batch`, and `POST /api/topology/validate`. Full schemas are in [OpenAPI](https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/openapi.json).

## Validation and limits

- Engine tests compare results against an independent exhaustive solver on seeded small graphs.
- All 36 released practice cases were run twice with identical results (timing excluded).
- The workbook has no labeled outcomes, so practice results do not provide an accuracy estimate.
- JSON requests are capped at 128 KiB; XLSX uploads at 2 MiB. Batch evaluation accepts up to 100 scenarios.
- Recent simulation results are process-local and bounded; cached export links can expire after restart or eviction.
- Telemetry is historical context, not proof of causality. Validate topology and mitigation assumptions with system owners.

## More information

| Guide | Covers |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Runtime components and data flow |
| [Algorithm](docs/ALGORITHM.md) | Rules R1–R6, scoring, paths, and complexity |
| [API](docs/API.md) | Endpoints, schemas, limits, and errors |
| [Evaluation](docs/EVALUATION.md) | Test evidence and measured timings |
| [Assumptions](docs/ASSUMPTIONS.md) | Interpretation and known limitations |
| [InsForge](docs/INSFORGE.md) | Hosted backend and deployment |
| [Workspace auth](docs/WORKSPACE_AUTH.md) | Authentication and repository reports |
| [Demo script](docs/DEMO_SCRIPT.md) | Eight-minute walkthrough |

## Credits

Abhigyan Singh supplied the product and hackathon brief and directed the build and frontend workflow. OpenAI Codex assisted with implementation, testing, and documentation. ImageGen produced interface references and the server illustration. The INNOVEDAM participant workbook and Rules sheet define the benchmark. The application does not send benchmark or repository data to an LLM.
