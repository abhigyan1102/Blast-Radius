# Evaluation

Measured locally on 28 November 2026 on arm64 macOS with Python 3.12.13 and Node 22.20.0.

## Released data

`make evaluate` ran all 36 released cases twice. Completed 36, failed 0, and matched all 36 result payloads when timing was excluded. An intentionally unknown ID produced one validation failure. The workbook contains no labels for practice outcomes. No jury key was used or obtained.

| Timing from one run | Wall time |
| --- | ---: |
| Practice batch including both passes and projection | 10.080 ms |
| Per-case engine minimum | 0.039 ms |
| Per-case engine median | 0.045 ms |
| Per-case engine p95, nearest rank | 0.379 ms |
| Per-case engine maximum | 0.400 ms |

Times exclude workbook load, HTTP and browser rendering. These are local observations for the released topology.

## Correctness and reliability

- The pytest suite passed 32 tests with 0 failures. Synthetic fixtures cover first-hop rules, mixed evidence, strongest-path upgrades, minimum hops, root re-entry, parallel edges, isolated nodes, malformed workbooks, and snapshot immutability.
- An independent exhaustive reference solver agreed on all 160 seeded small graphs for exact component risk, minimum hops, and direct/indirect flags. This is fixture coverage. Precision, recall and F1 for official unseen inputs require the jury key.
- Two topology SCCs contain cycles, `S032 ↔ S037` and `S042 ↔ S047`. All practice cases terminated. Dedicated fixtures exercise two-node cycles, larger cycles, root re-entry with a blocked contract, and self-loops.
- API tests exercised unseen input, invalid change and component inputs, bounded bodies, restricted CORS, CSV/JSON, workbook validation and activation, and sandbox immutability.
- `CH013` exposed 23 components including the root. Its 22 downstream results were High 1, Degraded 15, Uncertain 6. Assuming `L008` isolation yielded 3 downstream and reduced exposed downstream Tier 0 components from 6 to 0.
- A malformed XLSX, altered Rules, missing foreign key and duplicate ID were rejected. The prior dataset remained active when the import failed.

The results describe the public synthetic snapshot and independently constructed fixtures. Actual graph completeness, fallback viability, telemetry quality and production behavior require domain verification.
