<h1 align="center">BlastRadius</h1>

**See what a change could affect before you ship it.**

BlastRadius simulates infrastructure changes across a dependency graph. It shows which downstream components are exposed, traces the paths that carry risk, and lets engineers test mitigations before rollout. Built for **INNOVEDAM 2026 PS-04 · Before It Breaks**.

[Live app](https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev) · [Open simulator](https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/#simulator) · [API explorer](https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/docs) · [Run locally](#run-locally)

## Try the benchmark

The public simulator runs on the fictional participant workbook, with **60 components**, **107 dependencies**, **600 telemetry observations**, and **36 practice changes**.

1. In **Simulator**, select `CH013` and run the identity queue outage. The result shows **22 downstream exposures**, split into 1 High, 15 Degraded, and 6 Uncertain. The changed component appears separately.
2. Select an affected component to trace its strongest-risk path. Open **Impact report** to review the evidence and owner actions, or export CSV or JSON from the simulator.
3. Open **Test mitigation**, choose `L008` as the edge to isolate, add the action, and run the comparison.

| CH013 result | Baseline | With `L008` isolation assumed |
| --- | ---: | ---: |
| Downstream components exposed | 22 | 3 |
| Downstream Tier 0 components exposed | 6 | 0 |

**Workspace** is the signed-in view for public and private GitHub repository inspections. Saved reports cover dependency manifests and infrastructure files. The simulator uses the participant workbook as its topology source.

## Architecture

The React workspace and FastAPI API share one origin on InsForge Custom Compute. FastAPI serves the benchmark directly and forwards the workspace's auth and repository requests to InsForge.

```mermaid
flowchart TB
    UI["React workspace · Browser"]
    subgraph Compute["InsForge Custom Compute"]
        API["FastAPI"]
        Engine["Deterministic simulator"]
        Snapshot["Validated XLSX snapshot"]
        Cache["In-memory result cache"]
        API --> Engine
        Snapshot --> Engine
        Engine --> Cache
    end
    UI --> API
    API --> Platform["InsForge · Email auth and saved reports"]
    API --> Inspector["InsForge · Repository inspector"]
    Inspector --> GitHub["GitHub API"]
```

### How a simulation runs

```mermaid
flowchart LR
    Input["Change<br/>request"] --> Gate["First-hop<br/>contract filter"]
    Gate --> Score["Path risk"]
    Gate --> Reach["Reachability"]
    Score --> Explain["Paths and<br/>evidence"]
    Reach --> Explain
    Explain --> Result["Impact<br/>result"]
```

The engine follows workbook Rules R1–R6. A component's score comes from the strongest available path, ranked by its weakest edge. A separate traversal computes minimum hops and reachability. Unavailable considers every first-hop contract. API, schema, event, and auth incompatibility consider only their corresponding first-hop contracts. Mitigation edits use request-local topology variants.

## Data and API schemas

### Participant workbook

Components represent infrastructure elements. Each dependency names a provider and a consumer, and simulated exposure travels from provider to consumer. Telemetry independently records historical observations by component pair. The diagram lists the core fields and relationships tracked during validation.

```mermaid
erDiagram
    COMPONENT ||--o{ DEPENDENCY : "provider or consumer"
    COMPONENT ||--o{ TELEMETRY : "provider or consumer"
    COMPONENT ||--o{ PRACTICE_CHANGE : "is targeted by"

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
    }
```

### Simulation API

`POST /api/simulations` accepts a `Scenario`. Only `component_id` and `change_type` are required. `urgency` defaults to `Planned`, and `description` defaults to an empty string.

```bash
curl -fsS 'https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/simulations' \
  -H 'Content-Type: application/json' \
  -d '{"component_id":"S006","change_type":"Unavailable","urgency":"Planned"}'
```

| Schema | Key fields |
| --- | --- |
| `Scenario` | `component_id`, `change_type`, `urgency`, `description` |
| `SimulationResult` | `simulation_id`, `dataset_version`, `root_component`, `summary`, `affected_components`, `action_plan` |
| `AffectedComponent` | `component_id`, `risk`, `is_root`, `minimum_hop_distance`, `strongest_path_edge_ids`, `evidence_summary` |
| `MitigationRequest` | `scenario` and `edits`, such as `{"kind":"isolate","edge_id":"L008"}` |
| `ComparisonResult` | `original`, `variant`, `changes`, `changed_edges`, `assumptions` |

The generated [OpenAPI 3.1 schema](https://blastradius-api-f1c9b5c3-14a5-40e9-9d7e-8d90f20a044a.fly.dev/api/openapi.json) includes the full models. See the [REST API guide](docs/API.md) for batch evaluation, workbook validation, and exports.

### Saved repository inspections

InsForge persists one report per `(user_id, full_name)` in `public.repository_inspections`. The `user_id` references `auth.users.id`, and row-level security limits access to the report owner. Rows store repository metadata, the inspected commit SHA, a JSONB report, and the inspection timestamp. For a private repository, supply a token scoped to that repository with read access to its contents. The report schema has no token field. [SQL migration](migrations/20261128060925_repository-workspaces.sql) · [Workspace auth and token handling](docs/WORKSPACE_AUTH.md)

## Run locally

Install **Python 3.12**, **Node.js 22.12 or later**, and **Make**. On macOS, Homebrew provides `python@3.12` and `node@22`. If you install `node@22` through Homebrew, add `$(brew --prefix node@22)/bin` to your `PATH`.

```bash
git clone https://github.com/abhigyan1102/Blast-Radius.git
cd Blast-Radius
make setup
make dev
```

Open [localhost:5173](http://127.0.0.1:5173). FastAPI listens on port 8000 and serves the local [OpenAPI JSON](http://127.0.0.1:8000/api/openapi.json). The benchmark runs offline after dependency installation. To serve the built UI and API from port 8000, stop the development servers and run `make build` followed by `make api`.

The signed-in repository workspace requires a linked InsForge project. See the [deployment and local configuration guide](docs/INSFORGE.md).

| Command | What it checks or produces |
| --- | --- |
| `make test` | Python tests, ESLint, and TypeScript checks |
| `make build` | Type-checked production frontend bundle |
| `make evaluate` | Released practice inputs, determinism checks, and measured timings |
| `make smoke` | Playwright browser tests. Run the app first. Chrome is the default. |

For the built app, run `BLASTRADIUS_BASE_URL=http://127.0.0.1:8000 make smoke`. Set `BLASTRADIUS_BROWSER` to use an installed Chromium channel other than Chrome.

## Validation and limits

- All 36 released practice cases completed and produced identical results on repeat runs when timing was excluded. An independent exhaustive solver checks seeded small graphs. The workbook provides no labeled outcomes for an accuracy estimate. [Evaluation report](docs/EVALUATION.md)
- The results show modeled exposure from declared dependencies. Historical telemetry helps reviewers assess evidence. The viability of a mitigation still needs engineering verification. [Assumptions](docs/ASSUMPTIONS.md)
- Hosted workbook uploads can be validated against the benchmark schema. Local deployments can activate alternate workbooks. Simulation export links use a bounded backend cache and can expire. [Dataset analysis](docs/DATASET_ANALYSIS.md)

## Project references

| Topic | Guide |
| --- | --- |
| Engineering | [Architecture](docs/ARCHITECTURE.md) · [Algorithm and scoring](docs/ALGORITHM.md) |
| Operations | [InsForge deployment](docs/INSFORGE.md) · [Workspace auth](docs/WORKSPACE_AUTH.md) |
| Product | [Frontend coverage](docs/FRONTEND_FEATURE_MATRIX.md) · [Interaction notes](docs/design/WORKSPACE_ADDITIONS.md) |
| Hackathon | [Eight-minute jury demo](docs/DEMO_SCRIPT.md) · [Milestone log](PROGRESS.md) |

## Credits and disclosure

Abhigyan Singh supplied the product and hackathon brief and directed the build and frontend workflow. OpenAI Codex assisted with the implementation, testing, and documentation. ImageGen produced interface references and the server illustration. The `gpt-taste` and `image-to-code` skills informed the frontend.

The INNOVEDAM participant workbook and its Rules sheet define the benchmark. The application does not send repository or benchmark data to an LLM.
