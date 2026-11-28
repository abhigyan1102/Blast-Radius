from csv import DictReader
from io import BytesIO, StringIO

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from backend.app.data import read_workbook
from backend.app.main import app, JSON_LIMIT, XLSX_TYPE


@pytest.fixture
def client():
    with TestClient(app, base_url="http://127.0.0.1") as connection:
        yield connection


SCENARIO = {"component_id": "S006", "change_type": "Unavailable"}


def test_dataset_api(client):
    for path in ("health", "dataset/summary", "topology", "components", "dependencies", "changes", "cycles", "telemetry", "workspace"):
        response = client.get(f"/api/{path}")
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-store"
    assert len(client.get("/api/components").json()) == 60
    assert client.get("/api/components/S006").json()["component"]["component_id"] == "S006"
    assert client.get("/api/components/missing").status_code == 404
    topology = client.get("/api/topology").json()
    assert len(topology["dependencies"]) == 107
    assert topology["cycles"] == client.get("/api/cycles").json()
    telemetry = client.get("/api/telemetry").json()
    assert sum(pair["observation_count"] for pair in telemetry) == 600
    assert sum(pair["observation_count"] == 0 for pair in telemetry) == 2
    assert len(client.get("/api/telemetry", params={"consumer_id": "missing"}).json()) == 0
    assert client.get("/api/telemetry", params={"dataset_version": "old"}).status_code == 409
    workspace = client.get("/api/workspace").json()
    assert workspace["topology"]["dataset_version"] == workspace["summary"]["dataset_version"]
    assert len(workspace["practices"]) == 36
    assert client.get("/api/openapi.json").json()["paths"]["/api/simulations"]


def test_arbitrary_valid_input_and_exports(client):
    draft = {"component_id": "S001", "change_type": "Schema incompatible", "urgency": "Emergency", "description": "Unseen"}
    response = client.post("/api/simulations", json=draft)
    assert response.status_code == 200
    result = response.json()
    api_path = f"/api/simulations/{result['simulation_id']}"
    assert client.get(api_path).json() == result
    csv = client.get(f"{api_path}/export", params={"format": "csv"})
    rows = list(DictReader(StringIO(csv.text)))
    assert csv.headers["content-disposition"].endswith('.csv"')
    assert {(row["component_id"], row["risk"]) for row in rows} == {
        (item["component_id"], item["risk"]) for item in result["affected_components"]
    }
    assert rows[0]["is_root"] == "True"
    assert client.get(f"{api_path}/export").json() == result
    assert client.get("/api/simulations/unknown").status_code == 404


def test_bad_requests_body_limit_and_cors(client):
    assert client.post("/api/simulations", json=SCENARIO | {"component_id": "oops"}).status_code == 422
    assert client.post("/api/simulations", json=SCENARIO | {"change_type": "offline"}).status_code == 422
    assert client.post("/api/simulations", json=SCENARIO | {"description": "x" * 501}).status_code == 422
    oversized = client.post("/api/simulations", content=b"x" * (JSON_LIMIT + 1), headers={"Content-Type": "application/json"})
    assert oversized.status_code == 413
    assert client.post("/api/simulations", data=SCENARIO).status_code == 415
    assert client.get("/api/health", headers={"Host": "attacker.example"}).status_code == 400
    assert "access-control-allow-origin" not in client.get("/api/health", headers={"Origin": "https://attacker.example"}).headers
    assert client.get("/api/health", headers={"Origin": "http://localhost:5173"}).headers["access-control-allow-origin"] == "http://localhost:5173"


def test_sandbox_edits_and_immutability(client):
    baseline = client.post("/api/simulations", json=SCENARIO).json()
    prior = client.get("/api/topology").json()
    first = next(e for e in baseline["affected_edges"] if e["provider_id"] == SCENARIO["component_id"]
                 and e["strength"] == "Hard" and e["evidence"] == "Confirmed")
    soft = {"kind": "soften", "edge_id": first["edge_id"]}
    isolate = {"kind": "isolate", "edge_id": first["edge_id"]}
    for edit in (soft, isolate, {"kind": "evidence", "edge_id": first["edge_id"], "evidence": "Inferred"}):
        response = client.post("/api/simulations/mitigate", json={"scenario": SCENARIO, "edits": [edit]})
        assert response.status_code == 200
        result = response.json()
        assert result["original"]["simulation_id"] == baseline["simulation_id"]
        assert result["variant"]["simulation_id"] != baseline["simulation_id"]
        assert result["changed_edges"][0]["before"] == first
        assert result["original"]["affected_components"] != result["variant"]["affected_components"]
    assert client.get("/api/topology").json() == prior
    response = client.post("/api/simulations/mitigate/rank", json={"scenario": SCENARIO, "options": [soft, isolate]})
    keys = [entry["ranking_key"] for entry in response.json()]
    assert len(keys) == 2 and keys == sorted(keys)
    comparison = client.post("/api/simulations/compare", json={
        "before": SCENARIO, "after": SCENARIO | {"change_type": "Schema incompatible"}})
    assert comparison.status_code == 200


def test_compatible_and_proposed_fallback(client):
    compatible = [{"kind": "compatible"}]
    rejected = client.post("/api/simulations/mitigate", json={"scenario": SCENARIO, "edits": compatible})
    assert rejected.status_code == 422
    scenario = SCENARIO | {"change_type": "API incompatible"}
    response = client.post("/api/simulations/mitigate", json={"scenario": scenario, "edits": compatible})
    assert response.json()["variant"]["summary"]["downstream"] == 0
    assert response.json()["variant"]["summary"]["exposed"] == 1
    fallback = {"kind": "add", "dependency": {"provider_id": "S006", "consumer_id": "S060",
                "edge_id": "sandbox-1", "strength": "Soft", "evidence": "Observed", "contract_type": "API"}}
    response = client.post("/api/simulations/mitigate", json={"scenario": SCENARIO, "edits": [fallback]})
    assert response.status_code == 200
    assert response.json()["changed_edges"][0]["kind"] == "Added"
    assert any(change["component_id"] == "S060" and change["before"] == "Unexposed"
               and change["after"] == "Degraded" for change in response.json()["changes"])


def test_batch_and_validation_failure(client):
    request = {"practice": True, "scenarios": [SCENARIO, SCENARIO | {"component_id": "missing"}]}
    response = client.post("/api/simulations/batch", json=request)
    assert response.status_code == 200
    result = response.json()
    assert result["completed"] == result["deterministic"] == 37
    assert result["failed"] == 1
    assert result["cases"][0]["pairs"][0]["is_root"]
    assert result["cases"][-1]["error"].startswith("Unknown component")


def test_dataset_import_is_atomic_and_validate_only(client):
    raw = read_workbook().source_bytes
    initial = client.get("/api/dataset/summary").json()
    headers = {"Content-Type": XLSX_TYPE}
    workbook = load_workbook(BytesIO(raw))
    workbook["Components"]["B2"] = "Changed display name"
    output = BytesIO()
    workbook.save(output)
    revised = output.getvalue()
    checked = client.post("/api/topology/validate", content=revised, headers=headers)
    assert checked.status_code == 200 and checked.json()["activated"] is False
    assert client.get("/api/dataset/summary").json() == initial
    activated = client.post("/api/dataset/import?activate=true", content=revised, headers=headers)
    assert activated.status_code == 200 and activated.json()["activated"] is True
    invalid = client.post("/api/dataset/import?activate=true", content=b"invalid", headers=headers)
    assert invalid.status_code == 422
    assert client.get("/api/dataset/summary").json() == activated.json()["dataset"]


def test_hosted_workbook_cannot_replace_participant_dataset(client, monkeypatch):
    from backend.app import main

    monkeypatch.setattr(main, "CLOUD_MODE", True)
    dataset = read_workbook()
    response = client.post(
        "/api/dataset/import?activate=true",
        content=dataset.source_bytes,
        headers={"Content-Type": XLSX_TYPE},
    )
    assert response.status_code == 403
    workspace = client.get("/api/workspace").json()
    assert workspace["can_activate_workbook"] is False
    assert workspace["summary"]["dataset_version"] == dataset.version
