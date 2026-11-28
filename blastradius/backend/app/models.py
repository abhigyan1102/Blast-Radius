from datetime import datetime
from enum import Enum
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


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
