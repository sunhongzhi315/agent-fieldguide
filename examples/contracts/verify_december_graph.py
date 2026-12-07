"""Check Python tool progress and persisted message IDs with an in-memory graph."""

import asyncio
import json
import threading
from importlib.metadata import version

from langchain_core.messages import AIMessage
from langchain_core.tools import tool
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, ToolRuntime


def greet(_state: MessagesState) -> dict:
    return {"messages": [AIMessage(content="", tool_calls=[{
        "name": "progress", "args": {}, "id": "sample-call",
    }])]}


def build_graph(progress):
    graph = StateGraph(MessagesState)
    graph.add_node("prepare", greet)
    graph.add_node("tools", ToolNode([progress]))
    graph.add_edge(START, "prepare")
    graph.add_edge("prepare", "tools")
    graph.add_edge("tools", END)
    return graph.compile(checkpointer=InMemorySaver())


def check_message_ids(graph, config):
    snapshot = graph.get_state(config)
    state_ids = [message.id for message in snapshot.values["messages"]]
    assert all(state_ids)
    saved_inputs = [
        message
        for checkpoint in graph.get_state_history(config)
        for message in checkpoint.values.get("messages", [])
        if message.content == "example"
    ]
    assert len(saved_inputs) > 1
    assert {message.id for message in saved_inputs} == {state_ids[0]}
    return len(saved_inputs)


def check_sync() -> dict:
    delivered = threading.Event()
    order = []

    @tool
    def progress(runtime: ToolRuntime) -> str:
        """Report a synthetic progress event."""
        runtime.emit_output_delta("working")
        assert delivered.wait(5), "Tool progress arrived too late"
        order.append("returned")
        return "done"

    graph = build_graph(progress)
    config = {"configurable": {"thread_id": "sync"}}
    for event in graph.stream({"messages": [("user", "example")]}, config, stream_mode="tools"):
        if event["event"] == "tool-output-delta":
            order.append("delivered")
            delivered.set()
    assert order == ["delivered", "returned"]
    return {"order": order, "checkpoints_with_same_input_id": check_message_ids(graph, config)}


async def check_async() -> list:
    delivered = asyncio.Event()
    order = []

    @tool
    async def progress(runtime: ToolRuntime) -> str:
        """Report a synthetic progress event."""
        runtime.emit_output_delta("working")
        await asyncio.wait_for(delivered.wait(), timeout=5)
        order.append("returned")
        return "done"

    graph = build_graph(progress)
    config = {"configurable": {"thread_id": "async"}}
    async for event in graph.astream({"messages": []}, config, stream_mode="tools"):
        if event["event"] == "tool-output-delta":
            order.append("delivered")
            delivered.set()
    assert order == ["delivered", "returned"]
    return order


if __name__ == "__main__":
    assert version("langgraph") == "1.2.25"
    print(json.dumps({"langgraph": version("langgraph"), "sync": check_sync(),
                      "async_order": asyncio.run(check_async())}, indent=2))
