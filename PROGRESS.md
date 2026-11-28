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

## Backend API and sandbox

- Added FastAPI metadata, topology, simulation, comparison, sandbox, telemetry, batch, and CSV/JSON export routes. The workbook validation and activation endpoints take a bounded raw XLSX payload. The recent-result cache is bounded per process.
- Full Python suite: 30 passed. TestClient verified typed errors, CORS, body limits, unseen scenarios, exports, batch results, and snapshot immutability. The installed Starlette version reports a TestClient transport deprecation warning.
- CH013 sandbox isolation of L008 reduces downstream exposure from 22 to 3 and Tier 0 downstream exposure from 6 to 0, assuming the relationship can be isolated. Softening confirmed hard edge L013 removes one High exposure.
- Installed frontend dependencies and created the lockfile. Generated six independent frontend references and a standalone hero illustration. Next: integrate the six frontend views and verify in a browser.
