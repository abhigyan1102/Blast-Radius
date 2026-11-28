from collections import defaultdict, deque
from hashlib import sha256
from heapq import heappop, heappush
from time import perf_counter_ns

import networkx as nx

from ..models import AffectedComponent, Risk, Scenario, SimulationResult, SimulationSummary
from .evidence import path_evidence, recommendation
from .risk import BY_SCORE, CONTRACT, SCORES, edge_risk

ENGINE_VERSION = "1.0.0"
ASSUMPTIONS = (
    "R6: exposed components warrant review. This model estimates dependency exposure under the declared topology.",
    "Telemetry is historical context. Workbook or explicitly modeled sandbox evidence sets edge classification.",
    "Urgency prioritizes triage context. Risk follows R1–R5.",
)


class ScenarioError(ValueError):
    pass


def eligible_edges(graph, source, root, contract, compatible):
    if source == root and compatible:
        return ()
    return tuple(edge for edge in graph.outgoing.get(source, ()) if edge.consumer_id != root
                 and (source != root or contract is None or edge.contract_type == contract))


def widest_paths(root, adjacency):
    best = {root: SCORES[Risk.HIGH]}
    parent = {}
    pending = [(-best[root], root)]
    while pending:
        score, node = heappop(pending)
        if -score != best[node]:
            continue
        for edge in adjacency[node]:
            target = edge.consumer_id
            candidate = min(-score, SCORES[edge_risk(edge)])
            if candidate > best.get(target, 0):
                best[target], parent[target] = candidate, edge
                heappush(pending, (-candidate, target))
    return best, parent


def exposure(root, adjacency):
    distances = {root: 0}
    first_hops = defaultdict(set)
    direct = {edge.consumer_id for edge in adjacency[root]}
    pending = deque([(root, root)])
    while pending:
        source, first = pending.popleft()
        for edge in adjacency[source]:
            target = edge.consumer_id
            seed = target if source == root else first
            labels = first_hops[target]
            if seed in labels or len(labels) == 2:
                continue
            labels.add(seed)
            distances.setdefault(target, distances[source] + 1)
            pending.append((target, seed))
    indirect = {node for node, seeds in first_hops.items() if seeds.difference({node})}
    return distances, direct, indirect


def simulate(dataset, scenario: Scenario, *, graph=None, compatible=False, variant_id="") -> SimulationResult:
    start = perf_counter_ns()
    graph = graph if graph is not None else dataset.graph
    root = scenario.component_id
    if root not in graph.components:
        raise ScenarioError(f"Unknown component ID: {root}")
    contract = CONTRACT[scenario.change_type]
    adjacency = {node: eligible_edges(graph, node, root, contract, compatible) for node in graph.components}
    best, parent = widest_paths(root, adjacency)
    distances, direct, indirect = exposure(root, adjacency)
    affected_edges = tuple(sorted((edge for source in best for edge in adjacency[source]), key=lambda edge: edge.edge_id))
    affected_graph = nx.DiGraph((edge.provider_id, edge.consumer_id) for edge in affected_edges)
    affected_graph.add_nodes_from(best)
    affected = []
    plan = defaultdict(list)

    for node, score in sorted(best.items(), key=lambda item: (item[0] != root, -item[1], distances[item[0]], item[0])):
        edges = []
        cursor = node
        while cursor != root:
            edge = parent[cursor]
            edges.append(edge)
            cursor = edge.provider_id
        edges.reverse()
        path = (root, *(edge.consumer_id for edge in edges))
        steps = path_evidence(edges, dataset)
        component, risk = graph.components[node], BY_SCORE[score]
        reachable_count = len(nx.descendants(affected_graph, node))
        action = recommendation(component, scenario, risk, node in direct, reachable_count, steps)
        plan[action.owner].append(action)
        if not edges:
            explanation = "R5 assigns High to the changed root; downstream counts exclude it."
            rules = ("R5", "R6")
        else:
            weakest = ", ".join(step.edge.edge_id for step in steps if step.risk == risk)
            explanation = (
                f"R1 follows providers to consumers. R2 permits {edges[0].contract_type} on the first hop. "
                + ("R3 permits all later contract types. " if len(edges) > 1 else "")
                + f"R4 classifies the edges. Under R5, {weakest} sets this path's weakest-link risk to "
                f"{risk.value}. This is the strongest available classification."
            )
            rules = ("R1", "R2", *(("R3",) if len(edges) > 1 else ()), "R4", "R5", "R6")
        affected.append(AffectedComponent(
            component_id=node, component_name=component.name, domain=component.domain, owner=component.owner,
            criticality=component.criticality, risk=risk, is_root=node == root, is_direct=node in direct,
            is_indirect=node in indirect, minimum_hop_distance=distances[node], strongest_path=path,
            strongest_path_edge_ids=tuple(edge.edge_id for edge in edges), explanation=explanation,
            rule_ids=rules, evidence_summary=steps, recommended_actions=(action,),
        ))

    downstream = [item for item in affected if not item.is_root]
    warnings = list(dataset.warnings)
    if not downstream:
        warnings.append("No downstream component is exposed under this scenario.")
    if any(item.risk == Risk.UNCERTAIN for item in downstream):
        warnings.append("Uncertain paths require dependency verification.")
    assumptions = ASSUMPTIONS
    if compatible:
        assumptions += ("Sandbox assumes clients accept the proposed version without a breaking contract.",)
    digest = sha256(f"{dataset.version}/{ENGINE_VERSION}/{scenario.model_dump_json()}/{variant_id}".encode()).hexdigest()
    summary = SimulationSummary(
        exposed=len(affected), downstream=len(downstream), high=sum(x.risk == Risk.HIGH for x in downstream),
        degraded=sum(x.risk == Risk.DEGRADED for x in downstream),
        uncertain=sum(x.risk == Risk.UNCERTAIN for x in downstream),
        domains=len({x.domain for x in downstream}), owners=len({x.owner for x in downstream if x.owner}),
        direct=len(direct), indirect=len(indirect), tier_zero=sum(x.criticality == "Tier 0" for x in downstream),
    )
    return SimulationResult(
        simulation_id=digest[:32], root_component=graph.components[root], change_type=scenario.change_type,
        urgency=scenario.urgency, description=scenario.description, dataset_version=dataset.version, engine_version=ENGINE_VERSION,
        summary=summary, affected_components=tuple(affected), affected_edges=affected_edges,
        unaffected_components=tuple(c for node, c in graph.components.items() if node not in best),
        warnings=tuple(warnings), assumptions=assumptions,
        action_plan={owner: tuple(sorted(actions, key=lambda action: (-action.priority, action.component_id)))
                     for owner, actions in sorted(plan.items())},
        execution_time_ms=round((perf_counter_ns() - start) / 1_000_000, 3),
    )
