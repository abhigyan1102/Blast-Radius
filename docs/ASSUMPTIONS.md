# Assumptions

- Schema incompatible targets the Data contract. The workbook uses Schema for changes and Data for edge contracts.
- Strength ordering is High > Degraded > Uncertain > Unexposed. Equal scores use deterministic graph order. Exposure describes risk under the supplied dependency rules.
- The root can't be re-entered. Indirect exposure counts a non-repeating path with at least two edges. A self-loop alone on a direct target leaves it direct only.
- Telemetry timestamps use Asia/Kolkata input and output, with nearest-rank recorded latency percentiles. Status counts are observation counts. Recorded calls are a separate sum. Historical gaps do not invalidate declared dependencies. Telemetry-only pairs never enter the benchmark graph.
- A sandbox models assumptions about fallbacks, isolation, corrected evidence and compatibility. Run it independently from the base. Compatibility suppresses starting contract breakage and is defined only for incompatible changes. It leaves the root High for comparison consistency.
- Root High is always in exports. Affected domain, owner, risk and criticality counts exclude the root. Urgency and description do not change classification.
- The challenge book states the dates and duration but omits an exact start time. Development milestones are logged using observed local time.
