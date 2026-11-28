# REST API

The development UI proxies `/api` to the loopback FastAPI server. The built UI is same-origin. FastAPI exposes `/api/openapi.json` and interactive docs at `/api/docs`.

| Method and path | Behavior |
| --- | --- |
| GET `/api/health` | Liveness and active dataset fingerprint |
| GET `/api/workspace` | Summary, topology and practice scenarios from a single snapshot |
| GET `/api/dataset/summary` | Counts, provenance breakdowns, warnings and supported inputs |
| GET `/api/components`, `/api/components/{id}` | Inventory or details with providers, consumers and cycle groups |
| GET `/api/dependencies`, `/api/topology`, `/api/cycles` | Declared edges, full graph or strongly connected cycle groups |
| GET `/api/changes` | Released practice changes |
| GET `/api/telemetry` | Aggregates with optional `consumer_id`, `provider_id`, and `dataset_version` |
| POST `/api/simulations` | Simulate a JSON change object |
| POST `/api/simulations/compare` | Recompute JSON `before` and `after` scenarios |
| POST `/api/simulations/mitigate` | Recompute JSON `scenario` with request-local `edits` |
| POST `/api/simulations/mitigate/rank` | Rank independently simulated JSON `options` against a common `scenario` |
| POST `/api/simulations/batch` | Accept `practice: true`, an array of `scenarios`, or both |
| GET `/api/simulations/{id}` | Get a cached simulation |
| GET `/api/simulations/{id}/export?format=csv` | Download result. Use `format=json` for complete explanations. |
| POST `/api/topology/validate` | Validate a raw XLSX without activating it |
| POST `/api/dataset/import?activate=true` | Validate and activate a raw XLSX snapshot |

```bash
curl -sS http://127.0.0.1:8000/api/simulations \
  -H 'Content-Type: application/json' \
  -d '{"component_id":"S006","change_type":"Unavailable","urgency":"Planned"}'
```

Workbook routes take `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` content, a 2 MiB input limit and an optional `filename`. Requests are validated before replacing the active snapshot. JSON post bodies are capped at 128 KiB. Inputs that fail schema or domain validation return 422. An oversized body returns 413, wrong content type returns 415, stale telemetry requests return 409, and missing results return 404. CORS permits the two Vite localhost origins on port 5173. The server is designed to bind to loopback.
