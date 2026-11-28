# RippleGuard — Universal Change Impact Intelligence

> **InnoVedam Hackathon — December 2026**  
> **Problem Statement 4: Before It Breaks**  
> *Know what breaks before it breaks.*

RippleGuard helps organizations understand the downstream consequences of a proposed change before it is merged, deployed, or implemented. It builds an evidence-backed, versioned map of the technology ecosystem, simulates a proposed state, traces direct and indirect dependencies, and recommends tests and mitigations.

The complete source specification is [PS4_Before_It_Breaks_Complete_Workflow.txt](./PS4_Before_It_Breaks_Complete_Workflow.txt).

## Problem

Modern systems are interconnected across source code, APIs, databases, cloud resources, infrastructure, queues, identity systems, external services, and business operations. A small change—such as renaming an API field, dropping a database column, removing Redis, or revoking an IAM permission—can break consumers that are difficult to discover.

RippleGuard shifts the decision left:

```text
Discover → Normalize → Graph → Simulate → Propagate → Assess → Prevent → Learn
```

It is decision support, not a guarantee of safety. Evidence confidence, severity, and unknown coverage are reported separately so that missing information is never mistaken for a safe change.

## Complete end-to-end workflow

```text
1.  Admin creates a workspace and configures permissions
2.  Systems are connected, artifacts uploaded, and dependencies registered
3.  Adapters collect and normalize source data
4.  Components, contracts, relationships, and evidence are extracted
5.  Identities are resolved and a versioned dependency graph is built
6.  A proposed change arrives from a PR, migration, plan, config, or simulation
7.  The change is normalized into a temporary proposed-state graph
8.  Current and proposed states are compared
9.  Changed components and properties are identified
10. Reverse dependencies are traversed for direct and indirect impacts
11. Compatibility, alternative paths, and propagation conditions are evaluated
12. Technical impacts are mapped to business operations and owners
13. Severity, evidence confidence, and unknown dependencies are assessed
14. Tests, mitigations, rollout order, and rollback options are recommended
15. An evidence-backed report, graph, dashboard, and notifications are generated
16. A human reviews the findings and revises or approves the proposal
17. Unresolved risk returns the proposal to analysis
18. Approved changes proceed through the existing deployment process
19. Actual test and deployment results are observed
20. The graph is refreshed and outcomes are recorded
```

The proposed graph is isolated from the baseline graph. A simulation never executes the proposed change in production.

## Integration coverage

Adapters are designed to be read-only and least-privilege wherever possible. GitHub is one integration, not the entire product.

| Category | Examples | Evidence discovered |
| --- | --- | --- |
| Source code | GitHub, GitLab, Bitbucket, Azure DevOps, local repositories | Imports, exports, functions, APIs, packages |
| Databases | PostgreSQL, MySQL, MongoDB, SQLite, Redis, Firebase, Snowflake, BigQuery | Schemas, fields, queries, views, indexes, migrations |
| Cloud | AWS, Azure, Google Cloud, Vercel, Render, Cloudflare | Resources, hosting, metadata, permissions |
| Infrastructure | Terraform, Pulumi, Docker, Kubernetes, Helm, Istio, Nginx | Resources, routes, ports, images, proposed changes |
| APIs | REST, OpenAPI, GraphQL, gRPC, Postman, WebSockets, webhooks | Contracts, producers, consumers, field compatibility |
| CI/CD and monitoring | GitHub Actions, Jenkins, Argo CD, OpenTelemetry, Prometheus, Sentry, Datadog | Build, deployment, trace, error, and runtime evidence |
| Messaging | Kafka, RabbitMQ, SQS, SNS, Redis Pub/Sub, Google Pub/Sub | Topics, queues, producers, consumers, event schemas |
| Business and documentation | Salesforce, SAP, Jira, ServiceNow, Notion, Confluence, Drive | Workflows, ownership, diagrams, supplied dependencies |

Connectors only discover what their authorization and analysis methods expose. Secrets are not ingested unnecessarily.

## Canonical data model

Every adapter maps provider-specific data into common `Node`, `Edge`, and `Change` objects:

```text
Node   = id, type, name, environment, owner, criticality, version
Edge   = source, target, relationship, evidence, confidence, lastObserved
Change = source, operation, target, field, replacement, environment, status
```

Stable identities include the organization, environment, repository or service namespace, and version. Evidence and timestamps are retained, aliases are resolved, and staging is distinguished from production.

Typical nodes include repositories, files, functions, packages, services, API endpoints and fields, tables and columns, containers, cloud resources, roles, permissions, DNS records, queues, topics, tests, and business operations.

Typical edges include `IMPORTS`, `CALLS`, `CALLS_API`, `READS_FROM`, `WRITES_TO`, `HOSTED_ON`, `ROUTES_TO`, `AUTHENTICATES_WITH`, `REQUIRES_PERMISSION`, `PUBLISHES_TO`, `SUBSCRIBES_TO`, `DEPENDS_ON`, `SUPPORTS_OPERATION`, `TESTED_BY`, and `OWNED_BY`.

## Dependency discovery

1. Static analysis parses ASTs, imports, calls, API use, queries, and schema references.
2. Configuration analysis reads YAML, Docker Compose, Kubernetes, and Terraform plans.
3. Metadata analysis inspects catalogs, contracts, package manifests, cloud resources, and permissions.
4. Runtime analysis uses traces and logs to establish observed communication; lack of observation does not prove absence.
5. AI-assisted extraction identifies candidate links from documents and diagrams, preserving source references and marking them unverified.
6. Human verification lets owners confirm, correct, or register missing dependencies.

## Change analysis

Proposals may arrive from pull requests, migrations, infrastructure plans, API diffs, package updates, deployment previews, natural-language what-if requests, uploaded diffs, or visual graph edits. Ambiguous targets must be resolved before analysis, and simulations never execute in production.

The change engine uses AST diffs, schema comparison, API contract comparison, and infrastructure-plan analysis to identify added, removed, renamed, and modified components. It then:

1. Locates changed nodes in baseline and proposed graphs.
2. Traverses reverse dependency edges with BFS/DFS while handling cycles and retaining paths.
3. Checks contract compatibility, optional fields, defaults, pinned versions, and failover paths.
4. Propagates only plausible consequences, recording conditions and evidence.
5. Groups findings by component, repository, service, environment, and business operation.

Graph reachability identifies candidates, not guaranteed failures. The expected traversal cost is `O(V + E)` time and `O(V)` additional space, excluding stored paths and the graph itself.

## Risk and uncertainty

The MVP uses this illustrative score, with all inputs normalized to 0–100:

```text
R = 0.35B + 0.25I + 0.20C + 0.10T + 0.10U

B = breaking-change severity
I = blast radius
C = component or business criticality
T = relevant test-coverage gap
U = dependency uncertainty
```

Thresholds are low `< 40`, medium `40–69.99`, and high `≥ 70`. These weights are an unvalidated heuristic, not failure probabilities.

Findings are classified as:

- **Confirmed incompatibility:** concrete mismatch or failing check.
- **Likely impact:** strong dependency evidence, behavior not yet verified.
- **Possible impact:** indirect or inferred dependency with uncertainty.
- **Compatible within checked scope:** no incompatibility found in tested rules.
- **Unknown:** insufficient evidence or inaccessible external consumers.

## Business impact and outputs

Technical findings are mapped to operations such as login, checkout, payroll, onboarding, notifications, inventory, reporting, and backups. Ownership data recommends reviewers; traffic and transaction estimates are used only when reliable metrics exist.

Recommendations include backward-compatible contracts, expand/migrate/contract database migrations, consumer updates, targeted tests, dependency-aware rollout order, staged deployment, verified backups, fallback paths, and rollback checks.

Outputs include an interactive blast-radius graph, evidence-backed report, GitHub/GitLab comments and checks, CI/CD status, Slack/email notifications, reviewer recommendations, test suggestions, graph history, architecture-drift tracking, and reanalysis results.

The explanation layer receives structured findings, paths, and evidence—not unrestricted system access. Repository text and external content are treated as untrusted data and cannot override system rules.

## MVP scope

### Core

- Workspace management and access controls
- Universal `Node` / `Edge` / `Change` schema
- Repository scanner and GitHub PR or manual diff analysis
- SQL migration analysis and OpenAPI comparison
- Docker Compose parsing and manual dependency upload
- Graph traversal, compatibility rules, and risk/evidence reporting
- What-if simulation with isolated proposed-state graphs

### Expansion

Terraform plans, cross-repository package versions, OpenTelemetry traces, smart test selection, GitHub bot integration, graph history, Kubernetes, Kafka, business applications, security policy evaluation, historical risk prediction, and rollout planning.

Prioritize one reliable end-to-end flow over broad but incomplete connector coverage.

## Demo scenarios

Use a fictional e-commerce ecosystem containing React, Express, PostgreSQL, MongoDB, Redis, Docker, OpenAPI contracts, and multiple repositories.

| Scenario | Expected analysis |
| --- | --- |
| API change | Rename response `token` to `accessToken`; find web/mobile consumers and recommend an alias or coordinated update |
| Database migration | Drop `orders.total`; find queries, APIs, and BI reports and recommend replacement data and reconciliation tests |
| Cloud change | Delete an image bucket; find service and backup references, flag unknown external users, and verify recovery |
| Container change | Remove Redis; find session/cache consumers and evaluate fallback behavior and database-load risk |
| Security change | Revoke storage-read permission; identify affected service identities and alternate permissions |
| Event change | Remove `orderId` from `OrderCreated`; find inventory, email, and analytics consumers |
| What-if | Ask to remove a shared dependency and show the same analysis without executing the change |

Include a benign change, an unknown-dependency case, one corrected proposal with reanalysis, and ground-truth graphs. Report precision, recall, F1, false positives, false negatives, analysis time, and evidence correctness only when actually measured.

## Product surfaces

Overview, Integrations, Ecosystem Graph, Change Monitor, Impact Simulator, Impact Report, Risk Center, Business Impact, Architecture History, AI Architecture Assistant, and Settings/access controls.

## Proposed technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, React Flow or Cytoscape.js |
| Backend | Node.js and Express |
| Metadata and graph | MongoDB; Neo4j optional for advanced graph queries |
| Parsers | Babel/TypeScript compiler API, SQL/YAML parsers, OpenAPI comparison |
| AI | LLM API for extraction and explanations |
| Security | JWT/RBAC, encrypted secrets, tenant and evidence-level access controls |
| Operations | Docker; Redis/BullMQ, Socket.IO, and OpenTelemetry as optional enhancements |

The adapter pattern keeps provider-specific discovery separate from the core graph, change, impact, and risk engines.

## Security and limitations

- Use authorized sources, least-privilege credentials, tenant isolation, and encrypted secrets.
- Verify webhook signatures and handle duplicate deliveries safely.
- Never execute untrusted pull-request code with privileged credentials.
- Isolate optional test execution and keep simulations out of production.
- Static analysis misses dynamic behavior, runtime traces are incomplete, and inferred relationships may be wrong.
- Limit report visibility according to workspace permissions; do not disclose private cross-system evidence publicly.
- Human approval remains necessary for consequential changes.

## Repository structure

```text
InnoVedam/
├── docs/                 # Architecture, API specs, connector guides
├── adapters/             # Integration adapters
├── core/                 # Graph, change detection, and impact engines
├── risk/                 # Risk scoring and uncertainty
├── ai/                   # Prompts and explanation templates
├── frontend/             # Dashboard and simulator
├── api/                  # REST and WebSocket endpoints
├── tests/                # Unit, integration, and contract tests
└── docker/               # Dockerfiles and compose files
```

## Getting started

Setup will evolve with the MVP. Once the relevant project files exist:

```bash
git clone https://github.com/bhanu-agrawal/InnoVedam.git
cd InnoVedam
npm install
docker-compose up -d
npm test
```

## Documentation

- [Complete PS4 workflow](./PS4_Before_It_Breaks_Complete_Workflow.txt)
- [Architecture decisions](./docs/architecture.md) — coming soon
- [Adapter development guide](./docs/adapters.md) — coming soon
- [API reference](./docs/api.md) — coming soon

## Team and pitch

**InnoVedam Hackathon — December 2026** · **Problem Statement 4: Before It Breaks**

Organizations know what they are changing, but rarely know everything that change could affect. RippleGuard creates an evolving digital map of the technology ecosystem, simulates proposed changes across code, APIs, databases, infrastructure, security, and business operations, then explains the evidence, uncertainty, and preventive actions before production is affected.
