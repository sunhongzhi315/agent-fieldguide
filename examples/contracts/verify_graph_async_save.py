"""Run a synthetic async checkpoint failure on two fixed LangGraph versions."""

import asyncio
from importlib.metadata import version
import json
from typing import TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import START, StateGraph


class Task(TypedDict):
    phase: str


async def check(durability: str):
    save_failed = asyncio.Event()
    invocations: list[str] = []

    class FailingSaver(InMemorySaver):
        async def aput(self, config, checkpoint, metadata, new_versions):
            if checkpoint["channel_values"].get("phase") == "recorded":
                save_failed.set()
                raise ConnectionError("synthetic state storage failure")
            return await super().aput(config, checkpoint, metadata, new_versions)

    async def reserve_slot(state: Task):
        invocations.append("reserve_slot")
        return {"phase": "recorded"}

    async def prepare_notice(state: Task):
        invocations.append("prepare_notice")
        await asyncio.wait_for(save_failed.wait(), timeout=5)
        # Let the save future and its completion callback settle.
        await asyncio.sleep(0)
        await asyncio.sleep(0)
        return {"phase": "prepared"}

    async def deliver_notice(state: Task):
        invocations.append("deliver_notice")
        return {"phase": "delivered"}

    builder = StateGraph(Task)
    builder.add_sequence([reserve_slot, prepare_notice, deliver_notice])
    builder.add_edge(START, "reserve_slot")
    saver = FailingSaver()
    graph = builder.compile(checkpointer=saver)
    config = {"configurable": {"thread_id": "fixture"}}
    try:
        await graph.ainvoke({"phase": "initial"}, config, durability=durability)
    except ConnectionError as error:
        assert str(error) == "synthetic state storage failure"
    else:
        raise AssertionError("Expected the save failure to surface")

    checkpoint = await saver.aget_tuple(config)
    assert checkpoint is not None
    stored_phase = checkpoint.checkpoint["channel_values"].get("phase")
    assert stored_phase == "initial", stored_phase
    return {"durability": durability, "node_calls": invocations, "last_stored_phase": stored_phase}


async def main():
    release = version("langgraph")
    assert release in ("1.3.2", "1.3.3")
    asynchronous = await check("async")
    synchronous = await check("sync")
    expected = ["reserve_slot", "prepare_notice"]
    if release == "1.3.2":
        expected.append("deliver_notice")
    assert asynchronous["node_calls"] == expected, asynchronous
    assert synchronous["node_calls"] == ["reserve_slot"], synchronous
    print(json.dumps({
        "langgraph": release,
        "langgraph_checkpoint": version("langgraph-checkpoint"),
        "langchain_core": version("langchain-core"),
        "runs": [asynchronous, synchronous],
        "scope": "isolated synthetic nodes, in-memory saver, one injected checkpoint failure, no real side effects",
    }, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
