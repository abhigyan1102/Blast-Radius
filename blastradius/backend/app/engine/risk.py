from ..models import ChangeType, Dependency, Risk

CONTRACT = {
    ChangeType.UNAVAILABLE: None,
    ChangeType.API: "API",
    ChangeType.DATA: "Data",
    ChangeType.EVENT: "Event",
    ChangeType.AUTH: "Auth",
}
SCORES = {Risk.UNEXPOSED: 0, Risk.UNCERTAIN: 1, Risk.DEGRADED: 2, Risk.HIGH: 3}
BY_SCORE = {score: risk for risk, score in SCORES.items()}


def edge_risk(edge: Dependency) -> Risk:
    if edge.contract_type not in ("API", "Data", "Event", "Auth") or edge.evidence not in ("Confirmed", "Observed"):
        return Risk.UNCERTAIN
    return {"Hard": Risk.HIGH, "Soft": Risk.DEGRADED}.get(edge.strength, Risk.UNCERTAIN)
