# Architecture

BlastRadius runs a loopback-first modular monolith. The immutable workbook snapshot is shared by read routes. Simulations and comparison requests each work on a snapshot and return typed results. A bounded per-process cache supports recent lookups and exports.

```mermaid
flowchart LR
  XLS[Participant workbook] --> Ingest[Read-only XLSX validation]
  Ingest --> Base[Immutable dataset]
  UI[React views and React Flow] <--> REST[FastAPI and OpenAPI]
  REST --> Base
  REST --> Engine[Deterministic propagation]
  Base --> Engine
  REST --> Sandbox[Copy-on-write topology changes]
  Base --> Sandbox
  Sandbox --> Engine
  Engine --> Cache[Bounded recent results]
  Cache --> REST
```

```mermaid
flowchart LR
  Scenario[Validated component ID and change] --> Seed[Filter first-hop contracts]
  Seed --> Traverse[Compute bottleneck risk and reachability]
  Traverse --> Explain[Reconstruct paths and attach evidence]
  Explain --> Result[Result, engineering plan, exports]
```

An accepted imported workbook can replace the in-memory active snapshot for subsequent requests. Rejected inputs leave it in place. Results keep the source fingerprint and stored component metadata. Sandbox edits only create request-local variants.
