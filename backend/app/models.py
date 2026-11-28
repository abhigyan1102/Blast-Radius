from datetime import datetime
from enum import Enum
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator


Identifier = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, str_strip_whitespace=True)


class ChangeType(str, Enum):
    UNAVAILABLE = "Unavailable"
    API = "API incompatible"
    DATA = "Schema incompatible"
    EVENT = "Event incompatible"
    AUTH = "Auth incompatible"


class Urgency(str, Enum):
    PLANNED = "Planned"
    EMERGENCY = "Emergency"


class Risk(str, Enum):
    HIGH = "High"
    DEGRADED = "Degraded"
    UNCERTAIN = "Uncertain"
    UNEXPOSED = "Unexposed"


class Component(Record):
    component_id: Identifier
    name: Identifier
    domain: Identifier
    type: Identifier
    criticality: Identifier
    version: str | None = None
    owner: str | None = None


class Dependency(Record):
    edge_id: Identifier
    consumer_id: Identifier
    provider_id: Identifier
    contract_type: Identifier
    strength: Identifier
    evidence: Identifier


class Observation(Record):
    observation_id: Identifier
    timestamp: datetime
    consumer_id: Identifier
    provider_id: Identifier
    calls: int = Field(ge=0, strict=True)
    status: Identifier
    latency_ms: float | None = Field(default=None, ge=0, allow_inf_nan=False)


class Scenario(Record):
    component_id: Identifier
    change_type: ChangeType
    urgency: Urgency = Urgency.PLANNED
    description: Description = ""


class PracticeChange(Scenario):
    change_id: Identifier


class Rule(Record):
    rule: Identifier
    description: Description


class TelemetryPair(Record):
    consumer_id: Identifier
    provider_id: Identifier
    edges: tuple[Dependency, ...]
    observation_count: int
    total_calls: int
    statuses: dict[str, int]
    timeout_observations: int
    latency_samples: int
    latency_min_ms: float | None
    latency_mean_ms: float | None
    latency_p50_ms: float | None
    latency_p95_ms: float | None
    latency_max_ms: float | None
    latest_observation: datetime | None


class Action(Record):
    component_id: Identifier
    owner: str
    title: str
    reason: str
    priority: int


class PathStep(Record):
    edge: Dependency
    risk: Risk
    telemetry: TelemetryPair | None


class AffectedComponent(Record):
    component_id: Identifier
    component_name: str
    domain: str
    owner: str | None
    criticality: str
    risk: Risk
    is_root: bool
    is_direct: bool
    is_indirect: bool
    minimum_hop_distance: int
    strongest_path: tuple[str, ...]
    strongest_path_edge_ids: tuple[str, ...]
    explanation: str
    rule_ids: tuple[str, ...]
    evidence_summary: tuple[PathStep, ...]
    recommended_actions: tuple[Action, ...]


class SimulationSummary(Record):
    exposed: int
    downstream: int
    high: int
    degraded: int
    uncertain: int
    domains: int
    owners: int
    direct: int
    indirect: int
    tier_zero: int


class SimulationResult(Record):
    simulation_id: str
    root_component: Component
    change_type: ChangeType
    urgency: Urgency
    description: str
    dataset_version: str
    engine_version: str
    summary: SimulationSummary
    affected_components: tuple[AffectedComponent, ...]
    affected_edges: tuple[Dependency, ...]
    unaffected_components: tuple[Component, ...]
    warnings: tuple[str, ...]
    assumptions: tuple[str, ...]
    action_plan: dict[str, tuple[Action, ...]]
    execution_time_ms: float


class MitigationEdit(Record):
    kind: Literal["soften", "isolate", "evidence", "add", "compatible"]
    edge_id: Identifier | None = None
    evidence: Literal["Confirmed", "Observed", "Inferred"] | None = None
    dependency: Dependency | None = None

    @model_validator(mode="after")
    def check_parameters(self):
        received = {name for name in ("edge_id", "evidence", "dependency") if getattr(self, name) is not None}
        expected = {
            "soften": {"edge_id"},
            "isolate": {"edge_id"},
            "evidence": {"edge_id", "evidence"},
            "add": {"dependency"},
            "compatible": set(),
        }[self.kind]
        if received != expected:
            fields = ", ".join(sorted(expected))
            raise ValueError(f"{self.kind} expects {fields or 'no additional fields'}")
        return self


class MitigationRequest(Record):
    scenario: Scenario
    edits: tuple[MitigationEdit, ...] = Field(min_length=1, max_length=20)


class RankedMitigations(Record):
    scenario: Scenario
    options: tuple[MitigationEdit, ...] = Field(min_length=1, max_length=20)


class ScenarioComparison(Record):
    before: Scenario
    after: Scenario


class RiskChange(Record):
    component_id: Identifier
    component_name: str
    criticality: str
    before: Risk
    after: Risk


class EdgeChange(Record):
    kind: str
    edge_id: Identifier
    before: Dependency | None = None
    after: Dependency | None = None


class ComparisonResult(Record):
    original: SimulationResult
    variant: SimulationResult
    changes: tuple[RiskChange, ...]
    changed_edges: tuple[EdgeChange, ...]
    assumptions: tuple[str, ...]
    ranking_key: tuple[int, int, int, int]


class BatchRequest(Record):
    practice: bool = False
    scenarios: tuple[Scenario, ...] = Field(default=(), max_length=100)

    @model_validator(mode="after")
    def check_selection(self):
        if not self.practice and not self.scenarios:
            raise ValueError("Select practice cases or provide at least one scenario")
        return self


class RiskPair(Record):
    component_id: Identifier
    risk: Risk
    is_root: bool


class BatchItem(Record):
    scenario_id: str
    scenario: Scenario
    summary: SimulationSummary | None = None
    pairs: tuple[RiskPair, ...] = ()
    deterministic: bool | None = None
    execution_time_ms: float | None = None
    error: str | None = None


class BatchResult(Record):
    cases: tuple[BatchItem, ...]
    completed: int
    failed: int
    deterministic: int
    elapsed_ms: float
    dataset_version: str


class DatasetSummary(Record):
    dataset_version: str
    source_name: str
    components: int
    dependencies: int
    domains: int
    observations: int
    practice_changes: int
    cycles: int
    health: Literal["Validated"]
    strengths: dict[str, int]
    evidence: dict[str, int]
    criticality: dict[str, int]
    domain_counts: dict[str, int]
    warnings: tuple[str, ...]
    change_types: tuple[ChangeType, ...]
    urgencies: tuple[Urgency, ...]


class Topology(Record):
    components: tuple[Component, ...]
    dependencies: tuple[Dependency, ...]
    cycles: tuple[tuple[str, ...], ...]
    dataset_version: str


class ComponentDetails(Record):
    component: Component
    providers: tuple[Dependency, ...]
    consumers: tuple[Dependency, ...]
    cycles: tuple[tuple[str, ...], ...]


class ImportResult(Record):
    activated: bool
    dataset: DatasetSummary


class Workspace(Record):
    can_activate_workbook: bool
    topology: Topology
    summary: DatasetSummary
    practices: tuple[PracticeChange, ...]


class MitigationRank(Record):
    variant_id: str
    dataset_version: str
    summary: SimulationSummary
    assumptions: tuple[str, ...]
    ranking_key: tuple[int, int, int, int]
