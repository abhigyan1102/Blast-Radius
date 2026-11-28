# Eight-minute jury demo

## 0:00–1:00 · Why this exists

A small infrastructure change can reach systems outside the team's immediate dependency list. BlastRadius gives engineers the dependency paths, uncertainty and owner-specific tasks they need before shipping. Open Overview. Point out 60 components, 107 edges, six domains and two cycle groups in the released synthetic topology.

## 1:00–2:00 · Architecture and scoring

The React workspace calls a local FastAPI engine. The workbook is loaded into an immutable graph. Impact runs provider to consumer. The first hop respects the change contract. After that, all contracts can carry exposure. The heap chooses the strongest weakest-link risk. A separate traversal calculates minimum hops and direct versus indirect reachability. Root re-entry is suppressed to preserve the first-hop gate.

## 2:00–5:00 · Live product

1. In Infrastructure, search `S006` and select Neighborhood. Show its providers, downstream consumers and the direction legend.
2. In Simulator, load `CH013` and run it. Expect 22 downstream, with 1 High, 15 Degraded and 6 Uncertain. The changed root is included separately. Direct and indirect overlap.
3. Filter the results to Uncertain. Select a row and identify the weakest edge, declared evidence, historical observations and recommended verification. Switch the filter to High to show that `S009` uses a Confirmed Hard edge.
4. Open Test mitigation. Add the isolation of `L008`. The scenario assumes the relationship can be isolated. The engine recomputes to 3 downstream and 0 downstream Tier 0, versus 22 and 6 originally. If asked for another option, model a soft fallback for `L013` to remove the single High downstream exposure.

## 5:00–6:00 · Unseen input

In Evaluation, enter the judge's component ID and change type. Keep the practice checkbox clear for a single run. Inspect the component–risk pairs and download CSV or JSON. Use a practice batch if there is time. Explain that the released practice workbook supplies no answer key.

## 6:00–8:00 · Technical defence

- **Why a heap?** Once a node has the largest outstanding bottleneck, a weaker path prefix cannot improve it. Better pending paths replace earlier weaker estimates. Equal scores have stable traversal ties.
- **Why do cycles terminate?** Only strict improvements enter the heap. The reachability pass processes at most two qualifying first-hop labels per component. Returning to the root can never open a filtered contract.
- **What does Uncertain mean?** The strongest path still depends on an Unknown strength or Inferred or unsupported classification. It produces a verification task.
- **Does telemetry prove causality?** It is recorded consumer–provider history. The benchmark uses the declared model. Evidence edits are explicit sandbox assumptions.
- **Will a reduction make it safe to ship?** It shows modeled exposure after the assumed change. The action plan provides the tests needed to validate the assumption.
- **How was it tested?** Tests use hand-derived fixtures and an independent exhaustive small-graph solver. The 36 practice cases exercise the participant data. Unseen accuracy belongs to the jury validation.
- **Can this run offline?** Yes. Run the built workspace on loopback. It uses local assets, the bundled workbook and zero remote product APIs.
- **How far does it scale?** Traversal is polynomial. Long path explanations and fan-out recommendations add reporting cost. This prototype sets workbook and batch size limits.

## Backup

Before demo, run `make build` and start `make api`. Open `http://127.0.0.1:8000`. Keep the participant workbook in `data/`. If browser rendering or Chrome is unavailable, use `make evaluate` and the curl example in [API.md](API.md) to show live engine output from the same data.
