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
