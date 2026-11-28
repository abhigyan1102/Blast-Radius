from collections import defaultdict
from dataclasses import replace
from random import Random

import pytest
from pydantic import ValidationError

from backend.app.data import DatasetError, parse_workbook, read_workbook
from backend.app.engine.graph import Graph
from backend.app.engine.propagation import ScenarioError, simulate
from backend.app.models import Component, Dependency, Scenario


@pytest.fixture(scope="session")
def source():
    return read_workbook()


def edge(name, provider, consumer, contract="API", strength="Hard", evidence="Confirmed"):
    return Dependency(edge_id=name, provider_id=provider, consumer_id=consumer,
                      contract_type=contract, strength=strength, evidence=evidence)


def dataset(source, edges, nodes="ABCDEF"):
    components = [Component(component_id=name, name=name, domain="Test", type="Service",
                            criticality="Tier 0", owner="Team Test") for name in nodes]
    return replace(source, graph=Graph.build(components, edges), telemetry={}, warnings=())


def run(source, edges, change="Unavailable", root="A"):
    return simulate(dataset(source, edges), Scenario(component_id=root, change_type=change))


def pairs(result):
    return {item.component_id: item.risk.value for item in result.affected_components}


@pytest.mark.parametrize(("strength", "evidence", "expected"), [
    ("Hard", "Confirmed", "High"), ("Hard", "Observed", "High"), ("Soft", "Observed", "Degraded"),
    ("Unknown", "Confirmed", "Uncertain"), ("Hard", "Inferred", "Uncertain"),
    ("Soft", "Inferred", "Uncertain"), ("Hard", "Unrecognized", "Uncertain"),
    ("Unrecognized", "Confirmed", "Uncertain"),
])
def test_edge_classes_and_direction(source, strength, evidence, expected):
    edges = [edge("1", "A", "B", strength=strength, evidence=evidence)]
    assert pairs(run(source, edges)) == {"A": "High", "B": expected}
    assert pairs(run(source, edges, root="B")) == {"B": "High"}


@pytest.mark.parametrize(("change", "expected"), [
    ("API incompatible", "BF"), ("Schema incompatible", "C"), ("Event incompatible", "D"),
    ("Auth incompatible", "E"), ("Unavailable", "BCDEF"),
])
def test_contract_filter_and_downstream_other_contract(source, change, expected):
    edges = [edge(str(i), "A", node, contract) for i, (node, contract)
             in enumerate(zip("BCDE", ("API", "Data", "Event", "Auth")))]
    edges.append(edge("4", "B", "F", "Data"))
    assert set(pairs(run(source, edges, change))) == set("A" + expected)


def test_weakest_risk_and_upgrade(source):
    edges = [
        edge("1", "A", "B", strength="Soft"), edge("2", "A", "C"),
        edge("3", "C", "B"), edge("4", "B", "D", strength="Soft"),
        edge("5", "D", "E", evidence="Inferred"),
    ]
    result = run(source, edges)
    assert pairs(result) == {"A": "High", "B": "High", "C": "High", "D": "Degraded", "E": "Uncertain"}
    b = next(item for item in result.affected_components if item.component_id == "B")
    assert b.strongest_path == ("A", "C", "B")
    assert b.strongest_path_edge_ids == ("2", "3")
    assert b.minimum_hop_distance == 1 and b.is_direct and b.is_indirect
    assert result.summary.model_dump() == dict(exposed=5, downstream=4, high=2, degraded=1, uncertain=1,
                                              domains=1, owners=1, direct=2, indirect=3, tier_zero=4)


@pytest.mark.parametrize("edges", [
    [edge("1", "A", "B"), edge("2", "B", "A")],
    [edge("1", "A", "B"), edge("2", "B", "C"), edge("3", "C", "D"), edge("4", "D", "B")],
    [edge("1", "A", "B"), edge("2", "B", "B"), edge("3", "A", "A")],
])
def test_cycle_termination_and_no_repeated_path(source, edges):
    d = dataset(source, edges)
    assert d.graph.cycles
    result = run(source, edges)
    assert not next(x for x in result.affected_components if x.component_id == "B").is_indirect
    assert all(len(set(x.strongest_path)) == len(x.strongest_path) for x in result.affected_components)


def test_root_reentry_never_opens_other_contract(source):
    edges = [edge("1", "A", "B"), edge("2", "B", "A"), edge("3", "A", "C", "Auth")]
    result = run(source, edges, "API incompatible")
    assert pairs(result) == {"A": "High", "B": "High"}
    assert [x.edge_id for x in result.affected_edges] == ["1"]


def test_parallel_edges_keep_distinct_provenance(source):
    edges = [edge("bad", "A", "B", evidence="Inferred"), edge("good", "A", "B"),
             edge("different-contract", "A", "B", "Auth")]
    result = run(source, edges, "API incompatible")
    b = next(x for x in result.affected_components if x.component_id == "B")
    assert b.strongest_path_edge_ids == ("good",)
    assert not b.is_indirect
    assert {x.edge_id for x in result.affected_edges} == {"bad", "good"}


def test_unrecognized_contract_is_uncertain(source):
    edges = [edge("1", "A", "B", contract="Other")]
    assert pairs(run(source, edges)) == {"A": "High", "B": "Uncertain"}
    assert pairs(run(source, edges, "API incompatible")) == {"A": "High"}


def test_isolated_unknown_and_unsupported(source):
    result = run(source, [])
    assert pairs(result) == {"A": "High"}
    assert result.summary.downstream == result.summary.high == 0
    with pytest.raises(ScenarioError, match="Unknown component"):
        run(source, [], root="missing")
    with pytest.raises(ValidationError, match="change_type"):
        run(source, [], change="Hypothetical")


def test_invalid_workbooks(source):
    from io import BytesIO
    from openpyxl import load_workbook

    with pytest.raises(DatasetError, match="Invalid or unsupported XLSX"):
        parse_workbook(b"not a workbook", "broken.xlsx")
    mutations = [
        ("unknown provider_id", lambda book: setattr(book["Dependencies"]["C2"], "value", "MISSING")),
        ("duplicate component_id", lambda book: setattr(book["Components"]["A3"], "value", book["Components"]["A2"].value)),
        ("missing columns", lambda book: setattr(book["Telemetry"]["A1"], "value", "other_header")),
        ("Missing sheets", lambda book: book.remove(book["Rules"])),
        ("Rules must match", lambda book: setattr(book["Rules"]["B2"], "value", "Changed rule")),
    ]
    for expected, mutate in mutations:
        book = load_workbook(BytesIO(source.source_bytes))
        mutate(book)
        output = BytesIO()
        book.save(output)
        with pytest.raises(DatasetError, match=expected):
            parse_workbook(output.getvalue(), "broken.xlsx")


def test_all_practice_cases_repeat_deterministically(source):
    assert len(source.changes) == 36
    for change in source.changes:
        scenario = Scenario(**change.model_dump(exclude={"change_id"}))
        first, second = simulate(source, scenario), simulate(source, scenario)
        assert first.model_dump(exclude={"execution_time_ms"}) == second.model_dump(exclude={"execution_time_ms"})
        assert first.affected_components[0].component_id == change.component_id
        assert first.summary.exposed == first.summary.downstream + 1


def reference(edges, root, contract):
    paths = defaultdict(list)

    def visit(node, visited, risk):
        paths[node].append((risk, len(visited) - 1))
        for relation in edges:
            if relation.provider_id != node or relation.consumer_id in visited:
                continue
            if node == root and contract and relation.contract_type != contract:
                continue
            rank = 1
            if relation.evidence in {"Confirmed", "Observed"}:
                rank = {"Hard": 3, "Soft": 2}.get(relation.strength, 1)
            visit(relation.consumer_id, visited + (relation.consumer_id,), min(risk, rank))

    visit(root, (root,), 3)
    return {
        node: ({1: "Uncertain", 2: "Degraded", 3: "High"}[max(risk for risk, _ in options)],
               min(n for _, n in options), any(n == 1 for _, n in options), any(n > 1 for _, n in options))
        for node, options in paths.items()
    }


def test_reference_on_seeded_small_graphs(source):
    rng = Random(20261128)
    for _ in range(160):
        edges = [edge(str(i), rng.choice("ABCDEF"), rng.choice("ABCDEF"),
                      rng.choice(("API", "Data", "Auth")), rng.choice(("Hard", "Soft", "Unknown")),
                      rng.choice(("Confirmed", "Observed", "Inferred")))
                 for i in range(rng.randint(4, 24))]
        change, contract = rng.choice((("API incompatible", "API"), ("Schema incompatible", "Data"), ("Unavailable", None)))
        result = run(source, edges, change)
        actual = {x.component_id: (x.risk.value, x.minimum_hop_distance, x.is_direct, x.is_indirect)
                  for x in result.affected_components}
        assert actual == reference(edges, "A", contract)


def test_equal_risk_paths_explain_deterministically(source):
    edges = [edge("z", "A", "B"), edge("y", "A", "C"), edge("x", "B", "D"), edge("w", "C", "D")]
    first, reversed_input = run(source, edges), run(source, reversed(edges))
    assert first.model_dump(exclude={"execution_time_ms"}) == reversed_input.model_dump(exclude={"execution_time_ms"})
    target = next(x for x in first.affected_components if x.component_id == "D")
    assert target.strongest_path == ("A", "B", "D")
    assert target.strongest_path_edge_ids == ("z", "x")
