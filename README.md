<<<<<<< HEAD
# InnoVedam
=======
# RippleGuard — Universal Change Impact Intelligence

> **InnoVedam Hackathon — December 2026** | **Problem Statement 4: Before It Breaks**  
> **Tagline:** *Know what breaks before it breaks.*

---

## 🎯 Overview

RippleGuard creates an **evolving digital map** of an organization's technology ecosystem and **analyzes proposed changes before implementation**, merging or deployment. It traces downstream consequences across code, APIs, databases, infrastructure, security, and business operations — explaining risks with evidence, exposing uncertainty, and recommending preventive actions before changes reach production.

**Core Formula:**  
Universal Integration Adapters + Versioned Dependency Graph + Change Detection + Graph Traversal + Compatibility Rules + Risk & Uncertainty Assessment + AI Explanations + Preventive Recommendations

---

## 🚀 The Problem

Organizations know *what* they're changing, but rarely know *everything that change could affect*. A renamed API field, a dropped database column, a deleted S3 bucket, or a revoked IAM permission can cascade into broken UIs, failed payments, corrupted analytics, and security incidents — often discovered only after deployment.

RippleGuard shifts this left: **simulate first, deploy second.**

---

## ✨ Key Capabilities

| Capability | Description |
|------------|-------------|
| **Universal Integration Layer** | 13+ connector categories: GitHub, GitLab, databases (PostgreSQL, MongoDB, etc.), cloud (AWS, Azure, GCP), IaC (Terraform, Pulumi), APIs (REST, GraphQL, gRPC), containers (K8s, Docker), CI/CD, monitoring, messaging, business apps, documentation |
| **Versioned Dependency Graph** | Nodes: repos, files, functions, API endpoints, DB tables, containers, cloud resources, queues, business operations. Edges: IMPORTS, CALLS_API, READS_FROM, WRITES_TO, HOSTED_ON, PUBLISHES_TO, DEPENDS_ON, OWNED_BY, TESTED_BY |
| **Change Detection Engine** | AST diffs, schema comparisons, API contract diffs, infra plan analysis. Builds isolated proposed-state graphs — never overwrites baseline |
| **Impact Propagation** | BFS/DFS traversal of reverse dependencies with cycle handling, compatibility checking (contract mismatches, optional fields, version pinning, failover paths) |
| **Risk & Uncertainty Scoring** | `R = 0.35×BreakingSeverity + 0.25×BlastRadius + 0.20×Criticality + 0.10×TestGap + 0.10×Uncertainty` — thresholds: Low <40, Medium 40–69.99, High ≥70 |
| **Business Impact Mapping** | Technical impacts → real operations (login, checkout, payroll, onboarding) with ownership-based reviewer recommendations |
| **AI Explanations** | Structured findings → natural-language explanations: what changed, what might break, why, what's uncertain, how to mitigate |
| **Continuous Monitoring** | Reanalysis on proposal revision, post-deployment graph refresh, architecture drift tracking, semantic conflict detection |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      INTEGRATION ADAPTERS                        │
│  GitHub │ Databases │ Cloud │ IaC │ APIs │ Containers │ CI/CD  │
│  Monitoring │ Messaging │ Business Apps │ Docs │ ...            │
└─────────────────────────────┬───────────────────────────────────┘
                              │ Normalize (Node / Edge / Change)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                 UNIVERSAL DIGITAL DEPENDENCY GRAPH              │
│  Versioned snapshots • Evidence-backed edges • Ownership links  │
└─────────────────────────────┬───────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│ CHANGE DETECTION│ │ IMPACT PROPAG.  │ │ RISK ENGINE     │
│ Engine          │ │ Engine          │ │                 │
└────────┬────────┘ └────────┬────────┘ └────────┬────────┘
         │                   │                   │
         └───────────────────┼───────────────────┘
                             ▼
              ┌──────────────────────────────┐
              │     AI EXPLANATION LAYER     │
              │  Blast radius graph • Reports │
              │  GitHub checks • Slack alerts │
              │  Reviewer recs • Test suggestions│
              └──────────────────────────────┘
```

---

## 🔧 Tech Stack (Proposed)

| Layer | Technology |
|-------|------------|
| Frontend | React + TypeScript, Tailwind CSS, React Flow / Cytoscape.js |
| Backend | Node.js + Express |
| Metadata DB | MongoDB |
| Graph DB | Neo4j (optional for MVP) |
| Parsers | Babel/TypeScript Compiler API, SQL parsers, YAML parsers, OpenAPI diff |
| AI | LLM API for extraction & explanations |
| Auth | JWT + RBAC |
| Infra | Docker, Redis/BullMQ, Socket.IO, OpenTelemetry |

**Adapter pattern** ensures new integrations don't require core engine changes.

---

## 📦 Hackathon MVP Scope

**Core (must-have):**
- Workspace management
- Universal graph schema (Node/Edge/Change)
- Repository scanner (GitHub)
- PR / manual diff analysis
- SQL migration analysis
- OpenAPI comparison
- Docker Compose parsing
- Manual dependency upload
- Graph traversal + compatibility rules
- Risk/evidence reporting
- What-if simulation

**Advanced (stretch):**
- Terraform plan ingestion
- Cross-repo package versions
- OpenTelemetry trace ingestion
- Smart test selection
- GitHub bot integration
- Graph history & time-travel

---

## 🎬 Demo Scenario (Evaluation)

A fictional **e-commerce ecosystem** with:
- React frontend + Express backend
- PostgreSQL (orders, users) + MongoDB (catalog) + Redis (sessions)
- Docker Compose + API contracts (OpenAPI)
- Multiple repositories (web, mobile, backend, infra)

**Demonstrated flows:**
1. **PR Change:** Backend renames `login` response `token` → `accessToken` → detects consumers, recommends alias or coordinated update
2. **DB Migration:** `DROP COLUMN orders.total` → finds queries, APIs, BI reports → recommends replacement data & reconciliation tests
3. **Infra Change:** Terraform deletes S3 bucket → catalogs image service & backup refs → recommends migration + verified backups
4. **What-If:** Manual "remove Redis" request → detects session/cache deps → evaluates fallback & DB load impact

**Validation:** Ground-truth dependency graphs + expected impacts → measure precision, recall, F1, false positives/negatives, analysis time, evidence correctness.

---

## 🔒 Security & Limitations

- **Least-privilege, read-only access** where possible
- **Tenant isolation** + encrypted secrets + evidence-level access controls
- **Webhook signature verification** + duplicate delivery safety
- **No execution of untrusted PR code** with privileged credentials
- **Static analysis misses dynamic behavior** — runtime traces are incomplete
- **Inferred relationships may be wrong** — reports are decision support, not guarantees
- **Human approval remains necessary** for consequential changes

---

## 📁 Repository Structure

```
InnoVedam/
├── docs/                 # Architecture, API specs, connector guides
├── adapters/             # Integration adapters (one per system)
├── core/                 # Graph engine, change detection, impact propagation
├── risk/                 # Risk scoring, uncertainty quantification
├── ai/                   # LLM prompts, explanation templates
├── frontend/             # React dashboard (overview, graph, simulator, reports)
├── api/                  # REST + WebSocket endpoints
├── tests/                # Unit, integration, contract tests
└── docker/               # Dockerfiles, compose files
```

---

## 🚀 Getting Started

> **Note:** This is a hackathon project — setup instructions will evolve as the MVP takes shape.

```bash
# Clone
git clone https://github.com/bhanu-agrawal/InnoVedam.git
cd InnoVedam

# Install dependencies (when package.json exists)
npm install

# Start development (when docker-compose exists)
docker-compose up -d

# Run tests
npm test
```

---

## 📚 Documentation

- [Problem Statement & Full Workflow](PS4_Before_It_Breaks_Complete_Workflow.txt) — Complete 20-section specification
- [Architecture Decisions](docs/architecture.md) — *Coming soon*
- [Adapter Development Guide](docs/adapters.md) — *Coming soon*
- [API Reference](docs/api.md) — *Coming soon*

---

## 🤝 Contributing

This is a hackathon submission. For the duration of the event, the core team handles all changes. Post-hackathon, contributions will be welcome — see `CONTRIBUTING.md` (to be added).

---

## 📄 License

TBD — will be decided post-hackathon.

---

## 👥 Team

**InnoVedam Hackathon — December 2026**  
Problem Statement 4: *Before It Breaks*  
Project: **RippleGuard**

---

> *"Organizations know what they are changing, but rarely know everything that change could affect. RippleGuard creates an evolving digital map of their technology ecosystem and simulates proposed changes across code, APIs, databases, infrastructure, security and business operations. It traces downstream consequences, explains risks with evidence, exposes uncertainty and recommends preventive actions before changes reach production."*
>>>>>>> c269737267a004224c6a8254f7f7c57fec691157
