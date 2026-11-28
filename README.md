# BlastRadius

<p align="center">
  <strong>See what a change could affect before you ship it.</strong>
</p>

<p align="center">
  <a href="https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev">Live app</a>
  · <a href="https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/#simulator">Open simulator</a>
  · <a href="https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/docs">API explorer</a>
  · <a href="#quick-start">Run locally</a>
</p>

BlastRadius is an engineering impact-analysis workspace built for **INNOVEDAM 2026 PS-04: Before It Breaks**. It models a proposed infrastructure change across a dependency graph, identifies downstream exposure, explains the strongest risky path, and compares the baseline with isolated or softened relationships.

It is not a prediction engine and it does not claim to prove production safety. Results are deterministic simulations of the topology, contracts, evidence, and assumptions currently available to the workspace.

---

## What the app does

| Capability | Purpose |
| --- | --- |
| Infrastructure Explorer | Search components, inspect providers and consumers, and view neighborhoods and strongly connected cycle groups |
| Change Simulator | Select a practice change or enter a valid component and change type, then calculate downstream exposure |
| Impact Report | Review the root, affected components, evidence, owner actions, assumptions, and export options |
| Mitigation Lab | Isolate an edge, model a soft fallback, change evidence assumptions, add a proposed fallback, or preserve backward compatibility |
| Evidence Explorer | Compare declared provider–consumer evidence with historical calls, statuses, and latency |
| Evaluation | Run all 36 practice changes or submit unseen scenario data in JSON or CSV form |
| Dataset | Inspect workbook provenance and distributions, validate imports, and activate a compatible snapshot |
| Repository Workspace | Inspect public or authorized private GitHub repositories and save owner-scoped reports in InsForge |

### User flow at a glance

```mermaid
flowchart LR
    A["Choose an existing<br/>practice change"] --> B["Validate scenario"]
    C["Enter a component<br/>and change type"] --> B
    B --> D["Apply the first-hop<br/>contract gate"]
    D --> E["Traverse provider<br/>to consumer"]
    E --> F["Rank the weakest link<br/>on every path"]
    F --> G["Compute minimum hops"]
    G --> H["Attach evidence and<br/>owner actions"]
    H --> I["Return exposure summary"]
    I --> J{"Test a mitigation?"}
    J -->|Yes| K["Copy topology<br/>in memory"]
    K --> L["Apply isolated,<br/>soft, or proposed edits"]
    L --> M["Rerun independently"]
    M --> N["Compare baseline<br/>and variant"]
    J -->|No| O["View, export, or<br/>continue evaluating"]
```

---

## Benchmark snapshot

The public and local benchmark uses the participant workbook:

| Dataset item | Count |
| --- | ---: |
| Components | 60 |
| Declared dependencies | 107 |
| Telemetry observations | 600 |
| Practice changes | 36 |
| Workbook source | `data/PS04_Before_It_Breaks.xlsx` |

The workbook is fictional participant data. The application preserves the original workbook and keeps jury validation and answer keys separate.

### Recommended live example

Run practice case **CH013**, which targets **S006**.

| Result | Baseline | `L008` isolated |
| --- | ---: | ---: |
| Downstream components exposed | 22 | 3 |
| Downstream components by risk | High 1, Degraded 15, Uncertain 6 | Recomputed by the variant |
| Downstream Tier 0 components | 6 | 0 |

The root is also a result component, but downstream totals exclude it. The changed root is always reported as **High** and represented separately from downstream exposure.

---

## End-to-end architecture

```mermaid
flowchart TB
    subgraph Browser["React 19 + Vite workspace"]
        UI["Views and navigation"]
        Flow["React Flow topology"]
        Charts["Recharts and result views"]
        Client["Typed fetch API client"]
        UI --> Flow
        UI --> Charts
        Flow --> Client
        Charts --> Client
    end

    subgraph Local["Loopback deployment"]
        Proxy["Vite /api proxy"]
        FastAPI["FastAPI REST API"]
        State["Per-process application state"]
        Data["Read-only workbook loader"]
        Graph["Immutable dependency graph"]
        Engine["Propagation and reachability engine"]
        Mitigation["Request-local topology variants"]
        Cache["Recent-result cache · 24 entries"]
    end

    subgraph Cloud["InsForge deployment"]
        Compute["Custom Compute"]
        Auth["Email authentication"]
        DB["Postgres repository reports"]
        Edge["Repository inspector function"]
    end

    Client -->|Development| Proxy
    Proxy --> FastAPI
    Client -->|Built app / hosted app| FastAPI

    FastAPI --> State
    State --> Data
    Data --> Graph
    FastAPI --> Engine
    Graph --> Engine
    Engine --> Cache
    FastAPI --> Mitigation
    Graph --> Mitigation
    Mitigation --> Engine

    FastAPI -->|"Platform proxy"| Compute
    Compute --> Auth
    Compute --> DB
    Compute --> Edge
    Edge -->|"Read-only repository data"| GitHub["GitHub API"]
```

### Deployment modes

| Mode | Browser origin | API origin | Dataset |
| --- | --- | --- | --- |
| Development | `http://127.0.0.1:5173` | Vite proxy to `http://127.0.0.1:8000` | Local XLSX |
| Built loopback app | `http://127.0.0.1:8000` | Same origin | Local XLSX |
| InsForge hosted app | Hosted HTTPS origin | FastAPI on the hosted same origin | Workbook baked into the service |

The hosted workbook is fixed. The hosted dataset-import route is intentionally disabled. Local deployments may validate and activate compatible in-memory workbook snapshots.

---

## Request lifecycle

```mermaid
sequenceDiagram
    actor User
    participant UI as React workspace
    participant API as FastAPI
    participant Dataset as Immutable dataset
    participant Engine as Simulation engine
    participant Cache as Recent-result cache

    User->>UI: Select component and change type
    UI->>UI: Check basic form values
    UI->>API: POST /api/simulations
    API->>API: Validate JSON size and schema
    API->>Dataset: Resolve active dataset
    API->>Engine: Simulate scenario and graph
    Engine->>Engine: Filter eligible first-hop edges
    Engine->>Engine: Traverse provider to consumer
    Engine->>Engine: Compute risk bottlenecks
    Engine->>Engine: Compute minimum hops and direct/indirect flags
    Engine-->>API: Typed simulation result
    API->>Cache: Store by simulation ID
    API-->>UI: SimulationResult JSON
    UI-->>User: Summary, graph, paths, evidence, actions

    alt Export
        User->>UI: Export CSV or JSON
        UI->>API: GET /api/simulations/{id}/export
        API->>Cache: Retrieve recent result
        API-->>UI: Download
    else Mitigation
        User->>UI: Select sandbox edit
        UI->>API: POST /api/simulations/mitigate
        API->>Dataset: Read unchanged baseline
        API->>Engine: Build request-local patched graph
        Engine-->>API: Baseline and variant results
        API-->>UI: Comparison and edge changes
    end
```

Every accepted workbook snapshot receives a dataset fingerprint. Simulation results carry that fingerprint so the UI can distinguish which topology produced the result.

---

## Workbook and graph model

The workbook is read through `openpyxl` using read-only streaming validation. Required worksheets are `Readme`, `Components`, `Dependencies`, `Telemetry`, `Changes`, and `Rules`.

```mermaid
erDiagram
    COMPONENT ||--o{ DEPENDENCY : "provider"
    COMPONENT ||--o{ DEPENDENCY : "consumer"
    COMPONENT ||--o{ TELEMETRY : "provider"
    COMPONENT ||--o{ TELEMETRY : "consumer"
    COMPONENT ||--o{ PRACTICE_CHANGE : "target"

    COMPONENT {
        string component_id PK
        string name
        string domain
        string criticality
        string owner
    }
    DEPENDENCY {
        string edge_id PK
        string provider_id FK
        string consumer_id FK
        string contract_type
        string strength
        string evidence
    }
    TELEMETRY {
        string observation_id PK
        string provider_id FK
        string consumer_id FK
        datetime timestamp
        int calls
        string status
        float latency_ms
    }
    PRACTICE_CHANGE {
        string change_id PK
        string component_id FK
        string change_type
        string urgency
        string description
    }
```

### Core identifiers

| Identifier | Example | Meaning |
| --- | --- | --- |
| Component ID | `S006` | Unique infrastructure component |
| Edge ID | `L008` | Unique provider → consumer dependency |
| Change ID | `CH013` | Released practice scenario |
| Dataset version | SHA-derived fingerprint | Exact active workbook content |

### Dependency fields

- **Provider:** the component producing or providing the relationship.
- **Consumer:** the downstream component that depends on the provider.
- **Contract type:** `API`, `Data`, `Event`, or `Auth`.
- **Strength:** `Hard`, `Soft`, or `Unknown`.
- **Evidence:** `Confirmed`, `Observed`, or `Inferred`.

Exposure travels **provider → consumer**. A provider change reaches a consumer only through a relationship that the contract gate permits at the first hop.

---

## Simulation algorithm

### Rules R1–R6

| Rule | Behavior |
| --- | --- |
| R1 | Store declared dependencies by edge ID and traverse provider → consumer |
| R2 | Select the eligible contract set for the first hop |
| R3 | Allow all recognized downstream contract types after the first hop |
| R4 | Classify edge strength and evidence into `High`, `Degraded`, or `Uncertain` |
| R5 | The root is `High`; a path uses its weakest edge; a component uses its strongest path |
| R6 | Present exposure as modeled assumptions and evidence, not a production guarantee |

### First-hop contract gate

| Change type | Eligible first-hop contract types |
| --- | --- |
| `Unavailable` | API, Data, Event, Auth, and other declared contract types |
| `API incompatible` | API |
| `Schema incompatible` | Data |
| `Event incompatible` | Event |
| `Auth incompatible` | Auth |

Any later-hop edge is allowed by R3. That means a consumer reached through an eligible first hop can pass the change to downstream relationships of another contract type.

### Risk precedence

```text
High  >  Degraded  >  Uncertain  >  Unexposed
  3          2           1            0
```

An edge is classified as:

- **High:** Hard strength with Confirmed or Observed evidence.
- **Degraded:** Soft strength with Confirmed or Observed evidence.
- **Uncertain:** Unknown strength, Inferred evidence, or an unsupported edge classification.

The strongest available path to a component is the path whose weakest edge is highest. The engine uses a max-priority heap because a pending path with a stronger bottleneck must be considered before a path with a weaker bottleneck.

### Full scoring flow

```mermaid
flowchart TD
    Start["Start at changed root"] --> Gate{"Which change type?"}
    Gate -->|Unavailable| All["Include every first-hop contract"]
    Gate -->|API| API["Include API first-hop edges"]
    Gate -->|Schema| Data["Include Data first-hop edges"]
    Gate -->|Event| Event["Include Event first-hop edges"]
    Gate -->|Auth| Auth["Include Auth first-hop edges"]

    All --> Seed["Add seed components"]
    API --> Seed
    Data --> Seed
    Event --> Seed
    Auth --> Seed

    Seed --> Heap["Push eligible path state<br/>to strongest-risk heap"]
    Heap --> Pop["Pop highest bottleneck"]
    Pop --> Expand{"Unvisited or strictly<br/>stronger relaxation?"}
    Expand -->|No| Pop
    Expand -->|Yes| Edge["Inspect provider-to-consumer edges"]
    Edge --> Classify["Classify edge risk"]
    Classify --> Bottleneck["new = stronger of<br/>current and edge risk"]
    Bottleneck --> Relax{"Improved bottleneck<br/>for consumer?"}
    Relax -->|Yes| Push["Push consumer and path"]
    Relax -->|No| Pop
    Push --> Pop
```

### Reachability and exposure flags

The scoring pass is separate from reachability:

1. Breadth-first traversal calculates the minimum edge distance.
2. Each node retains at most two eligible first-hop labels.
3. The direct flag is true when an eligible first-hop edge reaches the component.
4. The indirect flag is true when the component is reached by a path of at least two edges with no repeated component.
5. A direct target can also be indirect if a different first-hop component reaches it.
6. Root re-entry is excluded to prevent cycles from bypassing the first-hop contract gate.

Strongly connected components are calculated separately for cycle-group views. Returning to the root is cut from simulation paths, while non-root cycles and self-loops do not improve a bottleneck score.

### Complexity

For `V` components and `E` dependencies:

- Widest-path traversal: `O((V + E) log(V + E))` time.
- Breadth-first reachability: `O(V + E)` time.
- Memory: `O(V + E)` plus retained path explanations.
- Per-component recommendation fan-out can cost `O(V(V + E))`.

Workbook and batch limits bound the reporting and export work.

---

## Mitigation sandbox

Mitigation uses a copy-on-write topology. The baseline graph is never modified. Each edit applies to a request-local variant and recomputes the engine independently.

```mermaid
flowchart LR
    Base["Immutable base graph"] --> Copy["Copy dependency map"]
    Copy --> E{"Edit kind"}
    E -->|Isolate| I["Remove one edge"]
    E -->|Soften| S["Change Hard to assumed Soft"]
    E -->|Evidence| V["Change evidence classification"]
    E -->|Add fallback| A["Add a proposed dependency"]
    E -->|Compatible| C["Preserve existing contract<br/>for supported changes"]
    I --> Graph["Build variant graph"]
    S --> Graph
    V --> Graph
    A --> Graph
    C --> Graph
    Graph --> Result["Run independent simulation"]
    Base --> Compare["Compare baseline"]
    Result --> Compare
    Compare --> Delta["Risk changes and changed edges"]
```

### Supported edits

| Edit | Example | Effect |
| --- | --- | --- |
| `isolate` | `{"kind":"isolate","edge_id":"L008"}` | Removes the relationship from the variant |
| `soften` | `{"kind":"soften","edge_id":"L013"}` | Assumes a confirmed Hard edge becomes Soft |
| `evidence` | `{"kind":"evidence","edge_id":"L008","evidence":"Observed"}` | Changes evidence for sandbox analysis |
| `add` | `{"kind":"add","dependency":{...}}` | Adds a proposed fallback relationship |
| `compatible` | `{"kind":"compatible"}` | Models backward-compatible existing-contract behavior |

Backward compatibility cannot mitigate `Unavailable`. It can only be selected once per request. Each fallback must use recognized contract and strength values and existing consumer/provider IDs.

The comparison report includes:

- Risk changes per component.
- Added, removed, or modified edges.
- Stated assumptions.
- Ranking key for `Tier 0`, `Tier 0 + High`, overall High, and downstream exposure.

An improvement in the sandbox is an engineering hypothesis, not proof that a mitigation will work.

---

## Workspace views

```mermaid
flowchart LR
    Home["Homepage"] --> Simulator["Change Simulator"]
    Home --> Workspace["Repository Workspace"]
    Sidebar["Shared sidebar"] --> Infrastructure["Infrastructure Explorer"]
    Sidebar --> Simulator
    Sidebar --> Mitigation["Mitigation Lab"]
    Sidebar --> Evidence["Evidence Explorer"]
    Sidebar --> Evaluation["Evaluation"]
    Sidebar --> Dataset["Dataset"]
    Sidebar --> Report["Impact Report"]
    Simulator --> Report
    Mitigation --> Report
    Evaluation --> Report
```

### Infrastructure Explorer

- Searches the 60 component IDs and names.
- Filters by domain, criticality, and ownership.
- Shows providers, consumers, edge contract types, and cycle membership.
- Supports focused neighborhoods and full graph navigation.

### Change Simulator

- Loads practice changes or accepts custom scenarios.
- Shows root, downstream counts, risk distribution, graph, strongest paths, and evidence.
- Exposes direct and indirect reachability.
- Exports the root-inclusive result as bounded CSV or JSON.

### Mitigation Lab

- Runs baseline and variant independently.
- Isolates or softens relationships.
- Supports explicit evidence and proposed fallback assumptions.
- Ranks individual options against the same original scenario.

### Evidence Explorer

- Compares declared edge strength and evidence with telemetry.
- Filters by provider or consumer.
- Shows calls, status, and latency for provider–consumer pairs.

### Evaluation

- Runs the 36 released practice cases.
- Accepts CSV headers `component_id,change_type,urgency,description`.
- Accepts a JSON array of scenario objects.
- Returns component–risk pairs and per-record validation failures.
- The practice workbook has no answer key, so it cannot measure official accuracy.

### Dataset

- Shows component, edge, telemetry, change, and cycle counts.
- Displays evidence and strength distributions.
- Validates compatible XLSX files before activation.
- Preserves the active snapshot when validation fails.

---

## REST API

The development UI proxies `/api` to the loopback server. The built UI is same-origin. FastAPI exposes interactive [Swagger documentation](http://127.0.0.1:8000/api/docs) and [OpenAPI JSON](http://127.0.0.1:8000/api/openapi.json).

### Common endpoints

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Liveness and active dataset fingerprint |
| `GET /api/workspace` | Workspace summary, topology, and practice changes |
| `GET /api/dataset/summary` | Counts and dataset provenance |
| `GET /api/components` | Component inventory |
| `GET /api/components/{id}` | Component details, providers, consumers, and cycles |
| `GET /api/dependencies` | Declared dependency inventory |
| `GET /api/topology` | Full topology |
| `GET /api/cycles` | Strongly connected cycle groups |
| `GET /api/changes` | Released practice changes |
| `GET /api/telemetry` | Historical provider–consumer evidence |
| `POST /api/simulations` | Simulate one scenario |
| `POST /api/simulations/compare` | Compare two scenarios |
| `POST /api/simulations/mitigate` | Run one request-local mitigation |
| `POST /api/simulations/mitigate/rank` | Rank independent mitigation options |
| `POST /api/simulations/batch` | Run practice and/or submitted scenarios |
| `GET /api/simulations/{id}` | Retrieve a cached result |
| `GET /api/simulations/{id}/export` | Export CSV or JSON |
| `POST /api/topology/validate` | Validate XLSX without activation |
| `POST /api/dataset/import` | Validate and optionally activate XLSX |

### Main scenario schema

```json
{
  "component_id": "S006",
  "change_type": "Unavailable",
  "urgency": "Planned",
  "description": "Identity queue outage"
}
```

Only `component_id` and `change_type` are required. `urgency` defaults to `Planned`, and `description` defaults to an empty string.

### Run one simulation

```bash
curl -fsS http://127.0.0.1:8000/api/simulations \
  -H 'Content-Type: application/json' \
  -d '{
    "component_id": "S006",
    "change_type": "Unavailable",
    "urgency": "Planned"
  }'
```

### Hosted simulation

```bash
curl -fsS \
  'https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/simulations' \
  -H 'Content-Type: application/json' \
  -d '{
    "component_id": "S006",
    "change_type": "Unavailable",
    "urgency": "Planned"
  }'
```

### API validation limits

| Condition | Behavior |
| --- | --- |
| Missing or invalid JSON fields | HTTP 422 |
| Unknown component or change | HTTP 422 |
| JSON body over 128 KiB | HTTP 413 |
| XLSX body over 2 MiB | HTTP 413 |
| Wrong POST content type | HTTP 415 |
| Stale telemetry dataset | HTTP 409 |
| Missing recent-result cache entry | HTTP 404 |

The result cache is bounded to 24 entries and is in-memory. Restarting the server clears cached export links.

---

## Repository workspace

The benchmark and repository workspace are intentionally labeled as separate workflows.

```mermaid
flowchart LR
    Signin["InsForge email auth"] --> Session["Authenticated browser session"]
    Session --> Inspect["Submit public URL or private repository"]
    Inspect --> Function["inspect-repository edge function"]
    Function -->|"Public URL or supplied token"| GitHub["GitHub API"]
    GitHub --> Inventory["Manifest and infrastructure inventory"]
    Inventory --> Report["Bounded static report"]
    Report --> DB["Owner-scoped Postgres row"]
    DB --> Dashboard["Saved repository workspace"]
```

### Storage model

The `public.repository_inspections` table stores one report per `(user_id, full_name)`:

| Field | Purpose |
| --- | --- |
| `user_id` | References `auth.users.id` |
| `full_name` | Repository owner/name |
| `commit_sha` | Inspected commit |
| `report` | JSONB report |
| `inspected_at` | Inspection timestamp |

Row-level security limits reads and writes to the authenticated report owner. GitHub tokens are used for the inspection and are not persisted in the report schema. Private repository access requires a repository-readable token.

See [Workspace auth](docs/WORKSPACE_AUTH.md) and [InsForge deployment](docs/INSFORGE.md).

---

## Quick start

### Requirements

- Python 3.12
- Node.js 22.12 or later
- npm
- Make
- macOS, Linux, or a compatible POSIX shell

On macOS with Homebrew:

```bash
brew install python@3.12 node@22
export PATH="$(brew --prefix node@22)/bin:$PATH"
```

### Install and start

```bash
git clone https://github.com/abhigyan1102/Blast-Radius.git
cd Blast-Radius
make setup
make dev
```

Open:

- Frontend: http://127.0.0.1:5173
- Backend health: http://127.0.0.1:8000/api/health
- API docs: http://127.0.0.1:8000/api/docs
- OpenAPI: http://127.0.0.1:8000/api/openapi.json

To run the built UI and API from one process:

```bash
make build
make api
```

Then open http://127.0.0.1:8000.

Stop the development servers before binding the API to port 8000. The API process normally serves static frontend assets after a successful build.

### Useful commands

| Command | Runs |
| --- | --- |
| `make setup` | Creates `.venv`, installs Python packages, and runs `npm ci` |
| `make dev` | Starts FastAPI and Vite development servers |
| `make dev-insforge` | Starts Vite in InsForge mode |
| `make api` | Starts FastAPI on `127.0.0.1:8000` |
| `make test` | Runs pytest, ESLint, and TypeScript checks |
| `make build` | Type-checks and produces the frontend production bundle |
| `make evaluate` | Runs the 36-case released practice evaluation |
| `make smoke` | Runs Playwright browser smoke tests |

For the built loopback app:

```bash
BLASTRADIUS_BASE_URL=http://127.0.0.1:8000 make smoke
```

Set `BLASTRADIUS_BROWSER` to select an installed Chromium distribution. Chrome is the default browser.

---

## Testing and validation

```mermaid
flowchart LR
    Fixtures["Synthetic graph fixtures"] --> EngineTests["Python engine tests"]
    Workbook["Participant workbook"] --> Practice["36 deterministic practice cases"]
    EngineTests --> Exhaustive["Independent exhaustive solver"]
    Exhaustive --> Compare["Exact risk and reachability comparison"]
    Practice --> Evaluate["Timing and determinism report"]
    API["FastAPI routes"] --> APITests["Typed errors and cache tests"]
    Frontend["React views"] --> Browser["Playwright browser checks"]
    EngineTests --> Suite["pytest + lint + typecheck"]
    APITests --> Suite
    Browser --> Build["Production build"]
```

Current validation evidence includes:

- `35` Python tests in the last full public-deployment milestone.
- Frontend ESLint and TypeScript checks.
- Production Vite build.
- Playwright coverage for the benchmark, mitigation, exports, workbook validation, and repository workflows.
- `CH013` repeated deterministically with 22 downstream exposures.
- `L008` isolation recomputed to 3 downstream exposures and 0 downstream Tier 0 exposures.
- An independent exhaustive reference solver on 160 seeded small graphs.

The exact test counts can change as code evolves. Use `make test` to verify the current checkout rather than relying on a historical count.

Local timing and complete release details are recorded in [Evaluation](docs/EVALUATION.md). The released workbook does not include official answer labels.

---

## Project structure

```text
Blast-Radius/
├── backend/
│   ├── app/
│   │   ├── engine/       # graph, propagation, risk, evidence, mitigation
│   │   ├── data.py       # workbook read and validation
│   │   ├── main.py       # FastAPI routes and process state
│   │   ├── models.py     # typed request and response models
│   │   └── evaluation.py # benchmark and export logic
│   └── tests/            # engine and API tests
├── frontend/
│   └── src/
│       ├── components/   # graph and shared UI
│       ├── site/         # public and repository views
│       └── views/        # benchmark feature views
├── insforge/
│   └── functions/        # repository inspector
├── migrations/
│   └── 20261128060925_repository-workspaces.sql
├── data/
│   └── PS04_Before_It_Breaks.xlsx
├── scripts/
│   ├── dev.sh
│   ├── build-repository-function.mjs
│   └── evaluate.py
└── docs/
```

---

## Limitations

- Risk is based on the supplied or sandboxed declared topology.
- Telemetry is historical context, not proof of causality or future behavior.
- Mitigation reductions describe assumed sandbox behavior; they do not approve rollout.
- The workbook is synthetic, and its practice results have no official answer key.
- The recent-result cache is process-local and cleared on restart.
- Local imports remain session-only and are not durable.
- Browser authentication tests use mocked sessions in some smoke runs; real inbox verification and two-user RLS checks remain release tests.
- Private repository reports require repository-readable authorization.
- The prototype has bounded workbook and evaluation limits and is not an enterprise discovery or change-management system.

---

## Eight-minute demo

For the shortest judge-safe walkthrough:

1. Open the **Infrastructure** view and find `S006`.
2. Open **Simulator** and load practice change `CH013`.
3. Confirm the baseline: 22 downstream exposures, 1 High, 15 Degraded, 6 Uncertain.
4. Select an affected component and explain its strongest path and evidence.
5. Open **Mitigation**, isolate `L008`, and run the comparison.
6. Confirm the variant: 3 downstream exposures and 0 downstream Tier 0.
7. Open **Evaluation**, enter an unseen component and change type, and export a result.
8. Explain that the practice workbook has no answer key and that assumptions require engineering verification.

See [Eight-minute jury demo](docs/DEMO_SCRIPT.md).

---

## Documentation

| Topic | Document |
| --- | --- |
| Architecture | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Algorithm and scoring | [docs/ALGORITHM.md](docs/ALGORITHM.md) |
| REST API | [docs/API.md](docs/API.md) |
| Evaluation | [docs/EVALUATION.md](docs/EVALUATION.md) |
| Dataset analysis | [docs/DATASET_ANALYSIS.md](docs/DATASET_ANALYSIS.md) |
| Assumptions | [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md) |
| Local and hosted InsForge | [docs/INSFORGE.md](docs/INSFORGE.md) |
| Workspace auth | [docs/WORKSPACE_AUTH.md](docs/WORKSPACE_AUTH.md) |
| Jury demo | [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) |
| Frontend feature matrix | [docs/FRONTEND_FEATURE_MATRIX.md](docs/FRONTEND_FEATURE_MATRIX.md) |
| Milestone log | [PROGRESS.md](PROGRESS.md) |

---

## Credits and disclosure

- **Abhigyan Singh** supplied the product and hackathon brief and directed the build and frontend workflow.
- **OpenAI Codex** assisted with repository implementation, graph algorithms, API, frontend, tests, and documentation.
- **ImageGen** produced interface references and the server illustration.
- The `gpt-taste` and `image-to-code` skills informed frontend design work.
- The INNOVEDAM participant workbook and Rules sheet define the benchmark.
- Application benchmark and repository data are not sent to an LLM.
- Dependencies are recorded in `backend/requirements.txt` and `frontend/package-lock.json`.

Additional individual team contributions should be recorded before submission.
