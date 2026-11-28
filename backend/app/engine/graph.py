from collections import defaultdict
from dataclasses import dataclass
from types import MappingProxyType
from typing import Mapping

import networkx as nx

from ..models import Component, Dependency


@dataclass(frozen=True)
class Graph:
    components: Mapping[str, Component]
    dependencies: tuple[Dependency, ...]
    outgoing: Mapping[str, tuple[Dependency, ...]]
    incoming: Mapping[str, tuple[Dependency, ...]]
    cycles: tuple[tuple[str, ...], ...]

    @classmethod
    def build(cls, components, dependencies):
        indexed = {c.component_id: c for c in sorted(components, key=lambda c: c.component_id)}
        edges = tuple(sorted(dependencies, key=lambda edge: edge.edge_id))
        outgoing, incoming = defaultdict(list), defaultdict(list)
        topology = nx.DiGraph()
        topology.add_nodes_from(indexed)
        for edge in edges:
            outgoing[edge.provider_id].append(edge)
            incoming[edge.consumer_id].append(edge)
            topology.add_edge(edge.provider_id, edge.consumer_id)
        cycles = (
            tuple(sorted(group))
            for group in nx.strongly_connected_components(topology)
            if len(group) > 1 or any(topology.has_edge(node, node) for node in group)
        )
        return cls(
            MappingProxyType(indexed),
            edges,
            MappingProxyType({key: tuple(value) for key, value in outgoing.items()}),
            MappingProxyType({key: tuple(value) for key, value in incoming.items()}),
            tuple(sorted(cycles)),
        )
