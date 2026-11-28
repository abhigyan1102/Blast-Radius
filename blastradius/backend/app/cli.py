import argparse
import json

from .data import read_workbook
from .engine.propagation import ScenarioError, simulate
from .models import ChangeType, Scenario


def main():
    parser = argparse.ArgumentParser(description="Run a BlastRadius change against the participant workbook.")
    inputs = parser.add_mutually_exclusive_group(required=True)
    inputs.add_argument("--practice", metavar="CHANGE_ID")
    inputs.add_argument("--component", metavar="COMPONENT_ID")
    parser.add_argument("--change", choices=[item.value for item in ChangeType])
    args = parser.parse_args()
    if args.component and not args.change or args.practice and args.change:
        parser.error("Supply --component with --change, or use --practice by itself.")
    dataset = read_workbook()
    if args.practice:
        practice = next((item for item in dataset.changes if item.change_id == args.practice), None)
        if practice is None:
            parser.error(f"Unknown practice ID: {args.practice}")
        scenario = Scenario(**practice.model_dump(exclude={"change_id"}))
    else:
        scenario = Scenario(component_id=args.component, change_type=args.change)
    try:
        result = simulate(dataset, scenario)
    except ScenarioError as exc:
        parser.error(str(exc))
    print(json.dumps({
        "dataset_version": result.dataset_version,
        "root_component": result.root_component.component_id,
        "summary": result.summary.model_dump(),
        "affected": [
            {"component_id": item.component_id, "risk": item.risk.value, "is_root": item.is_root,
             "direct": item.is_direct, "indirect": item.is_indirect,
             "strongest_path": item.strongest_path, "path_edges": item.strongest_path_edge_ids}
            for item in result.affected_components
        ],
    }, indent=2))


if __name__ == "__main__":
    main()
