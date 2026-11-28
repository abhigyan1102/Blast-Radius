# Participant data analysis

Source is the unmodified PS04 workbook from the participant pack. SHA-256 `d1a3f28acefc0f6ed7514d982adc0a7857c43cb5e62e8bbdc9a556a3441bc365`. Challenge book pp. 12–17 covers problem, minimums, jury protocol, scoring, and submissions.

| Sheet | Rows | Columns in source order |
| --- | ---: | --- |
| Readme | 10 | Title/field, participant marker/value |
| Components | 60 | component_id, name, domain, type, criticality, version, owner |
| Dependencies | 107 | edge_id, consumer_id, provider_id, contract_type, strength, evidence |
| Telemetry | 600 | observation_id, timestamp, consumer_id, provider_id, calls, status, latency_ms |
| Changes | 36 | change_id, component_id, change_type, description, urgency |
| Rules | 6 | rule, description |

No blank values, duplicate full rows, duplicate primary keys, or orphan component references were found. Component IDs and names are unique. There are 38 versions, six owners, and six domains of ten components each (Analytics, Billing, Commerce, Fulfillment, Identity, Platform). Gateway, API, Worker, Database, Cache, Queue, Adapter, Scheduler, Reporting and Policy each occur six times. Tier 0/1/2 counts are 19/16/25. All component fields are text.

API/Data/Event/Auth contracts occur 43/18/24/22 times. Hard/Soft/Unknown occurs 67/28/12 times and Confirmed/Observed/Inferred occurs 34/49/24 times. There are 107 distinct directed pairs, 36 distinct consumers, 35 providers, and zero self-loops or parallel edges. Telemetry covers 105 pairs with two declared pairs uncovered and zero telemetry-only pairs. There are 600 distinct ISO local IST timestamps, integer calls from 1 to 500 and integer latency from 1 to 800 ms. OK/Timeout/Retry observations occur 199/206/195 times. Status counts describe rows, and the calls column is summed separately.

Changes span 24 components. Unavailable/API/Schema/Event/Auth types occur 6/7/5/10/8 times. Planned/Emergency occurs 14/22 times. There are 35 distinct descriptions; repeated descriptions are valid. CH013 is a Planned Unavailable change to S006. Rules R1–R6 and their descriptions are stored as text. See [ALGORITHM.md](ALGORITHM.md) for their implementation.
