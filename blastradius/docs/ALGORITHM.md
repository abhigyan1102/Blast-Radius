# Simulation algorithm

| Rule | Implementation |
| --- | --- |
| R1 | Store every declared consumer-to-provider edge by its identifier. Traverse the reverse relationship, provider → consumer. |
| R2 | At the root, Unavailable selects all contracts. API, Schema, Event, and Auth incompatible select API, Data, Event, and Auth respectively. Unsupported inputs fail validation. |
| R3 | Downstream traversal may use all contract types. |
| R4 | Hard with Confirmed or Observed evidence is High. Soft with either is Degraded. Unknown strength, Inferred provenance and unrecognized edge classifications are Uncertain. An unrecognized contract is eligible only under an Unavailable first hop or during later hops, and its edge risk is Uncertain. |
| R5 | Root is High. A path takes the minimum edge risk. A component takes the maximum path risk. |
| R6 | Results describe exposure under the modeled assumptions. |

Precedence is High (3), Degraded (2), Uncertain (1), Unexposed (0). A max-priority queue expands the strongest current score. Any reachable path via a weaker queued prefix cannot later exceed that prefix. A strictly better relaxation replaces the score and predecessor. Stale entries are discarded. With deterministic component-ID heap ties and edge-ID adjacency order, the first winning equal-score predecessor is retained. Strongest-path explanations can differ from the minimum-hop route.

Paths exclude root re-entry. Otherwise a cycle could bypass the change contract gate. Non-root cycles and self-loops cannot improve a bottleneck score. Parallel edges are stored separately. Strongly connected components of the unfiltered topology surface cycle groups, including a singleton with a self-loop.

A separate breadth-first traversal calculates minimum hops and keeps up to two distinct eligible first-hop component labels per node. Direct exposure means an eligible first-hop edge exists. Indirect exposure means a path of at least two edges exists with no repeated component. A direct target also counts as indirect if a different first-hop component reaches it. Two labels suffice because only a target's own label must be excluded to answer that question. Root has distance zero and both flags false. Affected pairs include the root. Summary risk, owner, domain, and Tier 0 counts describe downstream components.

For V vertices and E edges, widest-path traversal is O((V+E) log(V+E)) time and O(V+E) space, including the heap and adjacency. Reachability is O(V+E) time and space. Output paths can total O(V²) in length. Per-component recommendation fan-out uses graph reachability over the exposed topology, worst-case O(V(V+E)) time. Workbook and batch limits keep this reporting work bounded.
