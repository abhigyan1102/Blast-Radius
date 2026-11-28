from collections import OrderedDict
from contextlib import asynccontextmanager
import json
import logging
from pathlib import Path
from threading import RLock
from time import perf_counter_ns
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool

from .data import DatasetError, MAX_WORKBOOK_BYTES, read_workbook, parse_workbook
from .engine.mitigation import compare, mitigate
from .engine.propagation import ScenarioError, simulate
from .evaluation import benchmark, export_simulation_csv
from .models import (
    BatchRequest, BatchResult, Component, ComponentDetails, ComparisonResult, DatasetSummary, Dependency,
    ImportResult, MitigationRequest, PracticeChange, RankedMitigations, Scenario, ScenarioComparison,
    SimulationResult, TelemetryPair, Topology,
)

log = logging.getLogger("uvicorn.error")
CACHE_LIMIT = 24
JSON_LIMIT = 128 * 1024
XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


class State:
    def __init__(self):
        self.dataset = read_workbook()
        self.cache = OrderedDict()
        self.lock = RLock()

    def remember(self, *results):
        with self.lock:
            for result in results:
                key = result.simulation_id
                self.cache[key] = result
                self.cache.move_to_end(key)
            while len(self.cache) > CACHE_LIMIT:
                self.cache.popitem(last=False)

    def recall(self, key):
        with self.lock:
            if key not in self.cache:
                raise HTTPException(404, "Simulation was not found in the recent-results cache")
            self.cache.move_to_end(key)
            return self.cache[key]


@asynccontextmanager
async def lifespan(app):
    app.state.store = await run_in_threadpool(State)
    yield


app = FastAPI(title="BlastRadius", version="1.0.0", lifespan=lifespan, docs_url="/api/docs",
              openapi_url="/api/openapi.json", redoc_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])
app.add_middleware(CORSMiddleware, allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


class LimitBody:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST" or not scope["path"].startswith("/api/"):
            await self.app(scope, receive, send)
            return
        request = Request(scope)
        workbook = scope["path"] in ("/api/dataset/import", "/api/topology/validate")
        allowed_type = XLSX_TYPE if workbook else "application/json"
        content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
        if content_type != allowed_type:
            response = JSONResponse({"detail": f"Content-Type must be {allowed_type}"}, status_code=415)
            await response(scope, receive, send)
            return
        limit = MAX_WORKBOOK_BYTES if workbook else JSON_LIMIT
        payload = bytearray()
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            part = message.get("body", b"")
            if len(payload) + len(part) > limit:
                response = JSONResponse({"detail": "Request body exceeds the permitted size"}, status_code=413)
                await response(scope, receive, send)
                return
            payload.extend(part)
            if not message.get("more_body"):
                break

        sent = False

        async def replay():
            nonlocal sent
            if sent:
                return await receive()
            sent = True
            return {"type": "http.request", "body": bytes(payload), "more_body": False}

        await self.app(scope, replay, send)


app.add_middleware(LimitBody)


@app.middleware("http")
async def log_request(request: Request, call_next):
    start = perf_counter_ns()
    response = await call_next(request)
    route = request.scope.get("route")
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        log.info(json.dumps({"event": "api_request", "method": request.method,
                             "route": getattr(route, "path", "unmatched"), "status": response.status_code,
                             "duration_ms": round((perf_counter_ns() - start) / 1_000_000, 3)}))
    return response


@app.exception_handler(RequestValidationError)
async def invalid_request(_request: Request, error: RequestValidationError):
    errors = [{"loc": entry["loc"], "message": entry["msg"]} for entry in error.errors()]
    return JSONResponse({"detail": errors}, status_code=422)


@app.exception_handler(ScenarioError)
@app.exception_handler(DatasetError)
async def invalid_input(_request: Request, error: ValueError):
    return JSONResponse({"detail": str(error)}, status_code=422)


def store(request):
    return request.app.state.store


@app.get("/api/health")
def health(request: Request) -> dict[str, str]:
    return {"status": "ok", "dataset_version": store(request).dataset.version}


@app.get("/api/dataset/summary")
def dataset_summary(request: Request) -> DatasetSummary:
    return store(request).dataset.summary()


@app.get("/api/components")
def components(request: Request) -> tuple[Component, ...]:
    return tuple(store(request).dataset.graph.components.values())


@app.get("/api/components/{component_id}")
def component(request: Request, component_id: str) -> ComponentDetails:
    graph = store(request).dataset.graph
    if component_id not in graph.components:
        raise HTTPException(404, "Component was not found")
    return ComponentDetails(component=graph.components[component_id], providers=graph.incoming.get(component_id, ()),
                            consumers=graph.outgoing.get(component_id, ()),
                            cycles=tuple(group for group in graph.cycles if component_id in group))


@app.get("/api/dependencies")
def dependencies(request: Request) -> tuple[Dependency, ...]:
    return store(request).dataset.graph.dependencies


@app.get("/api/topology")
def topology(request: Request) -> Topology:
    data = store(request).dataset
    graph = data.graph
    return Topology(components=tuple(graph.components.values()), dependencies=graph.dependencies,
                    cycles=graph.cycles, dataset_version=data.version)


@app.get("/api/changes")
def changes(request: Request) -> tuple[PracticeChange, ...]:
    return store(request).dataset.changes


@app.get("/api/cycles")
def cycles(request: Request) -> tuple[tuple[str, ...], ...]:
    return store(request).dataset.graph.cycles


@app.get("/api/telemetry")
def telemetry(request: Request, consumer_id: str | None = Query(default=None, max_length=100),
              provider_id: str | None = Query(default=None, max_length=100)) -> tuple[TelemetryPair, ...]:
    lookup = store(request).dataset.telemetry
    return tuple(value for (consumer, provider), value in lookup.items()
                 if (consumer_id is None or consumer_id == consumer) and (provider_id is None or provider_id == provider))


@app.post("/api/simulations")
def simulation(request: Request, scenario: Scenario) -> SimulationResult:
    state = store(request)
    result = simulate(state.dataset, scenario)
    state.remember(result)
    return result


@app.post("/api/simulations/compare")
def scenario_comparison(request: Request, input: ScenarioComparison) -> ComparisonResult:
    state = store(request)
    dataset = state.dataset
    result = compare(simulate(dataset, input.before), simulate(dataset, input.after))
    state.remember(result.original, result.variant)
    return result


@app.post("/api/simulations/mitigate")
def mitigation(request: Request, input: MitigationRequest) -> ComparisonResult:
    state = store(request)
    result = mitigate(state.dataset, input.scenario, input.edits)
    state.remember(result.original, result.variant)
    return result


@app.post("/api/simulations/mitigate/rank")
def rank_mitigations(request: Request, input: RankedMitigations) -> tuple[ComparisonResult, ...]:
    data = store(request).dataset
    original = simulate(data, input.scenario)
    results = [mitigate(data, input.scenario, (edit,), original=original) for edit in input.options]
    return tuple(sorted(results, key=lambda result: result.ranking_key))


@app.post("/api/simulations/batch")
def batch(request: Request, input: BatchRequest) -> BatchResult:
    return benchmark(store(request).dataset, input.practice, input.scenarios)


@app.get("/api/simulations/{simulation_id}")
def saved_simulation(request: Request, simulation_id: str) -> SimulationResult:
    return store(request).recall(simulation_id)


@app.get("/api/simulations/{simulation_id}/export")
def export_simulation(request: Request, simulation_id: str, format: Literal["csv", "json"] = "json") -> Response:
    result = store(request).recall(simulation_id)
    payload = export_simulation_csv(result) if format == "csv" else result.model_dump_json(indent=2)
    subtype = "text/csv" if format == "csv" else "application/json"
    return Response(payload, media_type=subtype,
                    headers={"Content-Disposition": f'attachment; filename="blastradius-{result.simulation_id}.{format}"'})


@app.post("/api/topology/validate")
@app.post("/api/dataset/import")
async def validate_import(request: Request, activate: bool = False,
                          filename: str = Query(default="import.xlsx", max_length=120)) -> ImportResult:
    if activate and request.url.path != "/api/dataset/import":
        raise HTTPException(400, "Use the dataset import route to activate a validated workbook")
    content = await request.body()
    dataset = await run_in_threadpool(parse_workbook, content, Path(filename).name)
    if activate:
        state = store(request)
        with state.lock:
            state.dataset = dataset
    return ImportResult(activated=activate, dataset=dataset.summary())


frontend_build = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if frontend_build.is_dir():
    app.mount("/", StaticFiles(directory=frontend_build, html=True), name="frontend")
