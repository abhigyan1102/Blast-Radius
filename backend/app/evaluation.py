from csv import writer
from io import StringIO
from time import perf_counter_ns

from .engine.propagation import ScenarioError, simulate
from .models import BatchItem, BatchResult, RiskPair, Scenario


def benchmark(dataset, include_practice, scenarios):
    start = perf_counter_ns()
    inputs = []
    if include_practice:
        inputs.extend((change.change_id, Scenario(**change.model_dump(exclude={"change_id"}))) for change in dataset.changes)
    inputs.extend((f"Unseen-{i}", scenario) for i, scenario in enumerate(scenarios, start=1))
    cases = []
    for scenario_id, scenario in inputs:
        try:
            one = simulate(dataset, scenario)
            two = simulate(dataset, scenario)
            repeatable = one.model_dump(exclude={"execution_time_ms"}) == two.model_dump(exclude={"execution_time_ms"})
            cases.append(BatchItem(scenario_id=scenario_id, scenario=scenario, summary=one.summary,
                                   execution_time_ms=one.execution_time_ms, deterministic=repeatable,
                                   pairs=tuple(RiskPair(component_id=x.component_id, risk=x.risk, is_root=x.is_root)
                                               for x in one.affected_components)))
        except ScenarioError as exc:
            cases.append(BatchItem(scenario_id=scenario_id, scenario=scenario, error=str(exc)))
    complete = sum(item.error is None for item in cases)
    return BatchResult(cases=tuple(cases), completed=complete, failed=len(cases) - complete,
                       deterministic=sum(item.deterministic is True for item in cases),
                       dataset_version=dataset.version, elapsed_ms=round((perf_counter_ns() - start) / 1_000_000, 3))


def export_simulation_csv(result):
    output = StringIO()
    csv = writer(output)
    csv.writerow(("component_id", "risk", "is_root", "is_direct", "is_indirect", "minimum_hop_distance", "strongest_path_edge_ids"))
    for item in result.affected_components:
        csv.writerow((safe_cell(item.component_id), item.risk.value, item.is_root, item.is_direct, item.is_indirect,
                      item.minimum_hop_distance, safe_cell(" | ".join(item.strongest_path_edge_ids))))
    return output.getvalue()


def safe_cell(value):
    # Preserve ordinary IDs while treating formula-like custom workbook identifiers as text.
    return "'" + value if value.lstrip().startswith(("=", "+", "-", "@")) else value
