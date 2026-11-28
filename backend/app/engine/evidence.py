from ..models import Action, ChangeType, PathStep, Risk
from .risk import edge_risk, SCORES

CHECKS = {
    ChangeType.UNAVAILABLE: ("Exercise fallback and failover", "Test redundancy and degraded service with the provider unavailable."),
    ChangeType.API: ("Run API contract tests", "Replay supported client requests and verify versioned compatibility."),
    ChangeType.DATA: ("Validate a backward-compatible migration", "Test old and new schema readers, writers, and rollback."),
    ChangeType.EVENT: ("Run event compatibility tests", "Validate event schemas against current consumers and replay representative events."),
    ChangeType.AUTH: ("Test authentication and authorization", "Verify token, scope, and policy compatibility across integrations."),
}


def path_evidence(edges, dataset):
    return tuple(
        PathStep(edge=edge, risk=edge_risk(edge), telemetry=dataset.telemetry.get((edge.consumer_id, edge.provider_id)))
        for edge in edges
    )


def recommendation(component, scenario, risk, direct, reachable_count, steps):
    if risk == Risk.UNCERTAIN:
        uncertain = ", ".join(step.edge.edge_id for step in steps if step.risk == Risk.UNCERTAIN)
        title, reason = "Verify dependency before sign-off", f"Confirm the contract, strength and provenance on {uncertain}."
    elif not steps or direct:
        title, reason = CHECKS[scenario.change_type]
    else:
        title = "Run downstream integration tests"
        reason = "Replay the strongest dependency path from the changed component through this consumer."
    if steps:
        reason += f" Path ends on {steps[-1].edge.edge_id} ({steps[-1].edge.evidence})."
    reason += f" {reachable_count} exposed components are reachable downstream of this component."
    tier = {"Tier 0": 3, "Tier 1": 2, "Tier 2": 1}.get(component.criticality, 0)
    confidence = min(({"Confirmed": 2, "Observed": 1}.get(s.edge.evidence, 0) for s in steps), default=2)
    priority = SCORES[risk] * 1_000_000 + tier * 100_000 + confidence * 10_000 + int(direct) * 1_000 + reachable_count
    return Action(component_id=component.component_id, owner=component.owner or "Unassigned",
                  title=title, reason=reason, priority=priority)
