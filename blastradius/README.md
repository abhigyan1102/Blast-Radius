# BlastRadius PS-04 simulation core

This milestone validates the released INNOVEDAM workbook and runs reproducible change-impact simulations from the terminal. It is a self-contained implementation of the participant benchmark rules.

From this directory, with Python 3.12 available:

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install --upgrade "pip>=26.2"
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python -m backend.app.cli --practice CH013
.venv/bin/python -m backend.app.cli --component S060 --change 'Auth incompatible'
.venv/bin/python -m pytest -q
```

The command emits JSON with root-inclusive component–risk pairs, direct and indirect flags, and the edge IDs on each strongest path. CH013 yields 22 downstream components: 1 High, 15 Degraded and 6 Uncertain. The root is counted separately in the downstream breakdown.

Tests cover all 36 released practice scenarios, hand-derived fixtures, and 160 seeded graphs checked against an independent reference solver. The practice workbook supplies no answer key. Exposure classifications describe this declared topology and evidence.

See [dataset analysis](docs/DATASET_ANALYSIS.md) and [algorithm and rules](docs/ALGORITHM.md). The workbook is copied from the synthetic participant release. OpenAI Codex assisted with implementation, tests, and documentation.
