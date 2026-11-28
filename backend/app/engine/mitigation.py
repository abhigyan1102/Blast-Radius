from hashlib import sha256

from ..models import ChangeType, ComparisonResult, EdgeChange, Risk, RiskChange
from .graph import Graph
from .propagation import ScenarioError, simulate
from .risk import SCORES


def compare(original, variant, changes=(), assumptions=()):
    baseline = {item.component_id: item for item in original.affected_components if not item.is_root}
    sandbox = {item.component_id: item for item in variant.affected_components if not item.is_root}
    deltas = []
    for node in sorted(baseline.keys() | sandbox.keys()):
        before = baseline[node].risk if node in baseline else Risk.UNEXPOSED
        after = sandbox[node].risk if node in sandbox else Risk.UNEXPOSED
        if before != after:
            item = baseline.get(node) or sandbox[node]
            deltas.append(RiskChange(component_id=node, component_name=item.component_name,
                                     criticality=item.criticality, before=before, after=after))
    deltas.sort(key=lambda change: ("Tier 0" != change.criticality,
                                   -max(SCORES[change.before], SCORES[change.after]), change.component_id))
    summary = variant.summary
    tier_zero_high = sum(x.criticality == "Tier 0" and x.risk == Risk.HIGH and not x.is_root
                         for x in variant.affected_components)
    ranking = (tier_zero_high, summary.tier_zero, summary.high, summary.downstream)
    return ComparisonResult(original=original, variant=variant, changes=tuple(deltas), changed_edges=changes,
                            assumptions=assumptions, ranking_key=ranking)


def mitigate(dataset, scenario, edits, *, original=None):
    base = dataset.graph
    patched = {edge.edge_id: edge for edge in base.dependencies}
    assumptions = []
    compatible = False
    for edit in edits:
        if edit.kind == "compatible":
            if scenario.change_type == ChangeType.UNAVAILABLE:
                raise ScenarioError("Backward compatibility cannot mitigate an Unavailable change")
            if compatible:
                raise ScenarioError("Backward compatibility was already selected")
            compatible = True
            assumptions.append("Current consumers can continue to use the existing contract.")
            continue
        if edit.kind == "add":
            edge = edit.dependency
            if edge.edge_id in patched:
                raise ScenarioError(f"Dependency ID is already in use: {edge.edge_id}")
            if edge.consumer_id not in base.components or edge.provider_id not in base.components:
                raise ScenarioError("Fallback requires an existing consumer and provider")
            if edge.consumer_id == edge.provider_id:
                raise ScenarioError("A component cannot be its own fallback")
            if edge.contract_type not in ("API", "Data", "Event", "Auth") or edge.strength not in ("Hard", "Soft", "Unknown"):
                raise ScenarioError("Fallback requires a recognized contract and strength")
            if edge.evidence not in ("Confirmed", "Observed", "Inferred"):
                raise ScenarioError("Fallback requires a recognized evidence classification")
            patched[edge.edge_id] = edge
            assumptions.append(f"{edge.edge_id} models a proposed fallback relationship. Existing dependencies remain in the variant unless separately edited.")
            continue
        edge = patched.get(edit.edge_id)
        if edge is None:
            raise ScenarioError(f"Unknown dependency ID: {edit.edge_id}")
        if edit.kind == "isolate":
            del patched[edge.edge_id]
            assumptions.append(f"{edge.edge_id} is isolated in this sandbox.")
        elif edit.kind == "soften":
            if edge.strength != "Hard":
                raise ScenarioError(f"{edge.edge_id} must be Hard before modeling a soft fallback")
            patched[edge.edge_id] = edge.model_copy(update={"strength": "Soft"})
            assumptions.append(f"{edge.edge_id} can degrade gracefully using an assumed fallback.")
        elif edit.kind == "evidence":
            patched[edge.edge_id] = edge.model_copy(update={"evidence": edit.evidence})
            assumptions.append(f"Evidence for {edge.edge_id} is hypothetically verified as {edit.evidence}.")

    original = original if original is not None else simulate(dataset, scenario)
    original_edges = {edge.edge_id: edge for edge in base.dependencies}
    changes = []
    for edge_id in sorted(original_edges.keys() | patched.keys()):
        before, after = original_edges.get(edge_id), patched.get(edge_id)
        if before != after:
            kind = "Added" if before is None else "Removed" if after is None else "Modified"
            changes.append(EdgeChange(kind=kind, edge_id=edge_id, before=before, after=after))
    variant_graph = Graph.build(base.components.values(), patched.values())
    fingerprint = sha256("\n".join(edit.model_dump_json() for edit in edits).encode()).hexdigest()
    variant = simulate(dataset, scenario, graph=variant_graph, compatible=compatible, variant_id=fingerprint)
    return compare(original, variant, tuple(changes), tuple(assumptions))
