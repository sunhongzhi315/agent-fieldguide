"""Compare v3 warnings with v2 streaming on a small graph without a model or server."""

import asyncio
from importlib.metadata import version
import json
from typing import TypedDict
import warnings

from langgraph.config import get_stream_writer
from langgraph.graph import START, StateGraph
from langgraph_sdk import get_client, get_sync_client


class ReportState(TypedDict):
    total: int


def calculate(state: ReportState):
    get_stream_writer()({"progress": "counting"})
    return {"total": state["total"] + 2}


def make_graph():
    graph = StateGraph(ReportState)
    graph.add_node("calculate", calculate)
    graph.add_edge(START, "calculate")
    graph.set_finish_point("calculate")
    return graph.compile()


async def main():
    graph_version = version("langgraph")
    sdk_version = version("langgraph-sdk")
    assert (graph_version, sdk_version) == ("1.3.3", "0.4.17")

    graph = make_graph()
    initial = {"total": 5}
    with warnings.catch_warnings(record=True) as old_sync:
        warnings.simplefilter("always")
        run = graph.stream_events(initial, version="v3")
        list(run)
    assert any('stream_events(version="v3")' in str(w.message) for w in old_sync)

    with warnings.catch_warnings(record=True) as old_async:
        warnings.simplefilter("always")
        run = await graph.astream_events(initial, version="v3")
        _ = [event async for event in run]
    assert any('astream_events(version="v3")' in str(w.message) for w in old_async)

    expected = [
        {"type": "custom", "ns": (), "data": {"progress": "counting"}},
        {"type": "updates", "ns": (), "data": {"calculate": {"total": 7}}},
    ]
    sync_events = list(graph.stream(initial, stream_mode=["custom", "updates"], version="v2"))
    async_events = [
        event async for event in graph.astream(initial, stream_mode=["custom", "updates"], version="v2")
    ]
    assert sync_events == async_events == expected

    with warnings.catch_warnings(record=True) as sdk_warnings:
        warnings.simplefilter("always")
        # Construct the objects only. No connection or server is involved.
        get_sync_client(url="http://127.0.0.1:9").threads.stream("synthetic-thread", assistant_id="fixture")
        get_client(url="http://127.0.0.1:9").threads.stream("synthetic-thread", assistant_id="fixture")
    assert sum('client.threads.stream()' in str(w.message) for w in sdk_warnings) == 2
    print(json.dumps({
        "langgraph": graph_version,
        "langgraph_sdk": sdk_version,
        "graph_v3_warnings": 2,
        "sdk_threads_stream_warnings": 2,
        "equal_sync_and_async_v2_events": sync_events,
        "scope": "local StateGraph, synthetic data, SDK stream objects created but no remote connection",
    }, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
