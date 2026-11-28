from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime
from hashlib import sha256
from io import BytesIO
from math import ceil
from pathlib import Path
from statistics import mean
from types import MappingProxyType
from typing import Mapping
from zipfile import BadZipFile, ZipFile
from zoneinfo import ZoneInfo

from defusedxml.common import DefusedXmlException
from openpyxl import load_workbook
from openpyxl.utils.exceptions import InvalidFileException
from pydantic import ValidationError

from .engine.graph import Graph
from .models import (
    ChangeType, Component, DatasetSummary, Dependency, Observation, PracticeChange,
    Rule, TelemetryPair, Urgency,
)

WORKBOOK = Path(__file__).resolve().parents[2] / "data" / "PS04_Before_It_Breaks.xlsx"
MAX_WORKBOOK_BYTES = 2 * 1024 * 1024
IST = ZoneInfo("Asia/Kolkata")
SCHEMAS = {"Components": Component, "Dependencies": Dependency, "Telemetry": Observation,
           "Changes": PracticeChange, "Rules": Rule}
CATEGORIES = {
    "contract_type": ("API", "Data", "Event", "Auth"),
    "strength": ("Hard", "Soft", "Unknown"),
    "evidence": ("Confirmed", "Observed", "Inferred"),
    "change_type": tuple(x.value for x in ChangeType),
    "urgency": tuple(x.value for x in Urgency),
    "criticality": ("Tier 0", "Tier 1", "Tier 2"),
    "status": ("OK", "Timeout", "Retry"),
}
STRICT_CATEGORIES = {"change_type", "urgency"}
OFFICIAL_RULES = {
    "R1": "Dependency direction: consumer relies on provider; impact traverses provider to consumer.",
    "R2": "Unavailable affects all first-hop contract types. Incompatible affects matching type only (API, Data, Event, Auth).",
    "R3": "After first hop, all downstream contract types may be exposed.",
    "R4": "Hard confirmed/observed = High; Unknown or Inferred = Uncertain; Soft confirmed/observed = Degraded.",
    "R5": "Path risk is weakest link; strongest path wins; root High. Cycles must terminate.",
    "R6": "Outputs are simulated risk exposure, not real outage predictions.",
}
LIMITS = {"Components": 500, "Dependencies": 2500, "Telemetry": 12000, "Changes": 100, "Rules": 20}


class DatasetError(ValueError):
    pass


@dataclass(frozen=True)
class Dataset:
    graph: Graph
    observations: tuple[Observation, ...]
    changes: tuple[PracticeChange, ...]
    rules: tuple[Rule, ...]
    telemetry: Mapping[tuple[str, str], TelemetryPair]
    version: str
    source_name: str
    source_bytes: bytes
    warnings: tuple[str, ...]

    def summary(self) -> DatasetSummary:
        components = tuple(self.graph.components.values())
        dependencies = self.graph.dependencies
        domains = Counter(c.domain for c in components)
        return DatasetSummary(
            dataset_version=self.version, source_name=self.source_name, components=len(components),
            dependencies=len(dependencies), domains=len(domains), observations=len(self.observations),
            practice_changes=len(self.changes), cycles=len(self.graph.cycles), health="Validated",
            strengths=dict(Counter(e.strength for e in dependencies)),
            evidence=dict(Counter(e.evidence for e in dependencies)),
            criticality=dict(Counter(c.criticality for c in components)), domain_counts=dict(sorted(domains.items())),
            warnings=self.warnings, change_types=tuple(ChangeType), urgencies=tuple(Urgency),
        )


def read_workbook(path: Path = WORKBOOK) -> Dataset:
    with path.open("rb") as contents:
        return parse_workbook(contents.read(MAX_WORKBOOK_BYTES + 1), path.name)


def parse_workbook(raw: bytes, source_name: str) -> Dataset:
    if not raw or len(raw) > MAX_WORKBOOK_BYTES:
        raise DatasetError("Workbook must contain between 1 byte and 2 MiB")
    try:
        with ZipFile(BytesIO(raw)) as archive:
            entries = archive.infolist()
            if len(entries) > 100 or sum(entry.file_size for entry in entries) > 20 * 1024 * 1024:
                raise DatasetError("Expanded workbook exceeds safety limits")
        book = load_workbook(BytesIO(raw), read_only=True, keep_links=False, data_only=False)
        try:
            missing = [name for name in ("Readme", *SCHEMAS) if name not in book.sheetnames]
            if missing:
                raise DatasetError(f"Missing sheets: {', '.join(missing)}")
            warnings = Counter()
            records = {
                name: read_sheet(book[name], name, schema, warnings)
                for name, schema in SCHEMAS.items()
            }
        finally:
            book.close()
    except DatasetError:
        raise
    except (BadZipFile, InvalidFileException, DefusedXmlException, OSError, ValueError, KeyError, IndexError, SyntaxError) as exc:
        raise DatasetError("Invalid or unsupported XLSX workbook") from exc

    if not records["Components"]:
        raise DatasetError("Components must contain at least one record")
    supplied_rules = {row.rule: " ".join(row.description.split()).casefold() for row in records["Rules"]}
    if supplied_rules != {key: value.casefold() for key, value in OFFICIAL_RULES.items()}:
        raise DatasetError("Rules must match the participant specification for R1 through R6")
    ids = {row.component_id for row in records["Components"]}
    for name, columns in {"Dependencies": ("consumer_id", "provider_id"),
                          "Telemetry": ("consumer_id", "provider_id"), "Changes": ("component_id",)}.items():
        for record in records[name]:
            for column in columns:
                value = getattr(record, column)
                if value not in ids:
                    identifier = next(iter(type(record).model_fields))
                    if name == "Changes":
                        identifier = "change_id"
                    raise DatasetError(f"{name} {getattr(record, identifier)}: unknown {column} {value}")
    graph = Graph.build(records["Components"], records["Dependencies"])
    observations = records["Telemetry"]
    return Dataset(
        graph, observations, records["Changes"], records["Rules"],
        MappingProxyType(aggregate(graph.dependencies, observations)),
        sha256(raw).hexdigest(), source_name, raw,
        tuple(f"{count} unrecognized or blank {field} values; original workbook retained" for field, count in sorted(warnings.items())),
    )


def read_sheet(sheet, name, schema, warnings):
    sheet.reset_dimensions()
    cells = sheet.iter_rows(max_col=32)
    first = next(cells, None)
    if not first:
        raise DatasetError(f"{name}: missing header")
    headers = [str(cell.value).strip().casefold() if cell.value is not None else "" for cell in first]
    active = [key for key in headers if key]
    if len(active) != len(set(active)):
        raise DatasetError(f"{name}: duplicate column headers")
    required = set(schema.model_fields)
    missing = required.difference(active)
    if missing:
        raise DatasetError(f"{name}: missing columns {', '.join(sorted(missing))}")
    index = {key: headers.index(key) for key in schema.model_fields}
    primary = "change_id" if name == "Changes" else next(iter(index))
    seen = set()
    records = []
    for row_count, row in enumerate(cells, start=2):
        if row_count > LIMITS[name] + 1:
            raise DatasetError(f"{name}: exceeds {LIMITS[name]} permitted rows")
        if all(row[number].value is None for number in index.values()):
            continue
        try:
            record = {}
            for key, col in index.items():
                cell = row[col]
                if cell.data_type == "f":
                    raise ValueError(f"{key}: formula cells are unsupported")
                value = cell.value
                if isinstance(value, str):
                    value = value.strip()
                if key == "timestamp":
                    if isinstance(value, str):
                        value = datetime.fromisoformat(value)
                    if not isinstance(value, datetime):
                        raise ValueError("timestamp must be ISO 8601")
                    value = value.replace(tzinfo=IST) if value.tzinfo is None else value.astimezone(IST)
                if key in CATEGORIES:
                    recognized = {x.casefold(): x for x in CATEGORIES[key]}
                    normalized = recognized.get(str(value).casefold())
                    if normalized:
                        value = normalized
                    elif key not in STRICT_CATEGORIES:
                        warnings[key] += 1
                        value = value or "Unknown"
                if value is not None or schema.model_fields[key].is_required():
                    record[key] = value
            item = schema.model_validate(record)
            key = getattr(item, primary)
            if key in seen:
                raise ValueError(f"duplicate {primary} {key}")
            seen.add(key)
            records.append(item)
        except (ValueError, ValidationError) as exc:
            if isinstance(exc, ValidationError):
                detail = "; ".join(f"{'.'.join(map(str, e['loc']))}: {e['msg']}" for e in exc.errors())
            else:
                detail = str(exc)
            raise DatasetError(f"{name} row {row_count}: {detail}") from exc
    return tuple(records)


def aggregate(edges, observations):
    declared, recorded = defaultdict(list), defaultdict(list)
    for edge in edges:
        declared[edge.consumer_id, edge.provider_id].append(edge)
    for observation in observations:
        recorded[observation.consumer_id, observation.provider_id].append(observation)
    result = {}
    for consumer, provider in sorted(declared.keys() | recorded.keys()):
        pair = (consumer, provider)
        rows = recorded[pair]
        statuses = Counter(o.status for o in rows)
        latencies = sorted(o.latency_ms for o in rows if o.latency_ms is not None)
        n = len(latencies)
        result[pair] = TelemetryPair(
            consumer_id=consumer, provider_id=provider, edges=tuple(declared[pair]),
            observation_count=len(rows), total_calls=sum(o.calls for o in rows),
            statuses=dict(sorted(statuses.items())), timeout_observations=statuses["Timeout"],
            latency_samples=n, latency_min_ms=latencies[0] if n else None,
            latency_mean_ms=round(mean(latencies), 2) if n else None,
            latency_p50_ms=latencies[ceil(0.50 * n) - 1] if n else None,
            latency_p95_ms=latencies[ceil(0.95 * n) - 1] if n else None,
            latency_max_ms=latencies[-1] if n else None,
            latest_observation=max((o.timestamp for o in rows), default=None),
        )
    return result
