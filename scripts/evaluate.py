"""Run the released practice inputs with an independent validation failure case."""

from json import dumps
from math import ceil
from statistics import median

from backend.app.data import read_workbook
from backend.app.evaluation import benchmark
from backend.app.models import Scenario


def main():
    data = read_workbook()
    practice = benchmark(data, True, ())
    invalid_id = "unknown-evaluation-component"
    while invalid_id in data.graph.components:
        invalid_id += "-"
    invalid = benchmark(data, False, (Scenario(component_id=invalid_id, change_type="Unavailable"),))
    timings = sorted(case.execution_time_ms for case in practice.cases if case.execution_time_ms is not None)
    candidate = next((case for case in practice.cases if case.scenario_id == "CH013"), None)
    report = {
        "dataset_version": practice.dataset_version,
        "practice_completed": practice.completed,
        "practice_failed": practice.failed,
        "deterministic_repeats": practice.deterministic,
        "cycle_groups": data.graph.cycles,
        "induced_validation_failures": invalid.failed,
        "practice_elapsed_ms": practice.elapsed_ms,
        "practice_engine_ms": {
            "min": timings[0], "median": round(median(timings), 3),
            "p95": timings[ceil(.95 * len(timings)) - 1], "max": timings[-1],
        } if timings else {},
        "ch013": candidate.summary.model_dump() if candidate and candidate.summary else None,
    }
    print(dumps(report, indent=2))
    if practice.failed or practice.deterministic != practice.completed or invalid.failed != 1:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
