"""Observe LangGraph 1.3.4 deadline behavior with synthetic nodes."""

import asyncio
from importlib.metadata import version
import json
import time
from typing import TypedDict
import warnings

from langgraph.graph import START, StateGraph


class State(TypedDict):
    counter: int


def compile_graph(node):
    return StateGraph(State).add_node("count", node).add_edge(START, "count").set_finish_point("count").compile()


def check_sync():
    events = []

    def count(state: State):
        events.append("sync_started")
        time.sleep(0.12)
        events.append("sync_finished")
        return {"counter": state["counter"] + 1}

    graph = compile_graph(count)
    graph.step_timeout = 0.025
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        try:
            graph.invoke({"counter": 0})
        except TimeoutError:
            events.append("timeout_received")
        else:
            raise AssertionError("Expected a sync timeout")
    assert any("step_timeout" in str(warning.message) for warning in caught)
    assert events == ["sync_started", "sync_finished", "timeout_received"], events
    return events


async def check_async():
    events = []

    async def count(state: State):
        events.append("async_started")
        try:
            await asyncio.sleep(0.25)
        except asyncio.CancelledError:
            events.append("async_cancelled")
            raise
        raise AssertionError("Node should have been cancelled")

    graph = compile_graph(count)
    graph.step_timeout = 0.05
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        try:
            await graph.ainvoke({"counter": 0})
        except TimeoutError:
            events.append("timeout_received")
        else:
            raise AssertionError("Expected an async timeout")
    assert not any("step_timeout" in str(warning.message) for warning in caught)
    assert events == ["async_started", "async_cancelled", "timeout_received"], events
    return events


def main():
    release = version("langgraph")
    assert release == "1.3.4"
    print(json.dumps({"langgraph": release, "langgraph_checkpoint": version("langgraph-checkpoint"),
                      "sync_invoke": check_sync(), "async_ainvoke": asyncio.run(check_async()),
                      "scope": "synthetic local nodes, no model, remote tool, or persistent write"}, indent=2))


if __name__ == "__main__":
    main()
