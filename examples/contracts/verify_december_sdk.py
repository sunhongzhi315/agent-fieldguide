"""Check published SDK behavior with synthetic messages and a temporary database."""

import argparse
import asyncio
import json
from importlib.metadata import version
from pathlib import Path
from tempfile import TemporaryDirectory

from agents import Agent, RunConfig, Runner, RunState, UserError, function_tool
from agents.agent_output import AgentOutputSchema
from agents.extensions.memory import AdvancedSQLiteSession
from agents.items import ToolCallOutputItem
from agents.testing import ScriptedModel, assistant_message, function_call
from pydantic import RootModel


async def confirm_approval(denial_first: bool) -> dict:
    executed = []

    @function_tool(needs_approval=True)
    async def record(value: str) -> str:
        """Record a synthetic approval outcome in memory."""
        executed.append(value)
        return value

    model = ScriptedModel([
        [function_call("record", {"value": value}, call_id=value) for value in ("a", "b", "c")],
        [assistant_message("done")],
    ])
    agent = Agent(name="fixture", model=model, tools=[record])
    config = RunConfig(tracing_disabled=True)
    paused = await Runner.run(agent, "Synthetic case", run_config=config)
    a, b, c = paused.interruptions
    state = paused.to_state()
    if denial_first:
        state.reject(a, always_reject=True, rejection_message="Skip A")
        state.reject(b, rejection_message="Skip B")
        expected = ["c"]
        expected_outputs = ["Skip A", "Skip B", "c"]
    else:
        state.approve(a, always_approve=True)
        state.approve(b)
        expected = ["a", "b"]
        expected_outputs = ["a", "b", "Skip C"]

    snapshot = state.to_json()
    assert snapshot["$schemaVersion"] == "1.26"
    state = await RunState.from_json(agent, snapshot)
    if denial_first:
        state.approve(c, always_approve=True)
    else:
        state.reject(c, always_reject=True, rejection_message="Skip C")
    snapshot = state.to_json()
    result = await Runner.run(agent, await RunState.from_json(agent, snapshot), run_config=config)
    outputs = [item.output for item in result.new_items if isinstance(item, ToolCallOutputItem)]
    assert sorted(executed) == expected
    assert outputs == expected_outputs
    assert result.final_output == "done"
    return {"executed": sorted(executed), "tool_outputs": outputs}


async def compare_state_file(path: Path, reading_previous: bool) -> dict:
    agent = Agent(name="snapshot-demo", model=ScriptedModel([[assistant_message("done")]]))
    if reading_previous:
        snapshot = json.loads(path.read_text())
        try:
            await RunState.from_json(agent, snapshot)
        except UserError as error:
            assert "schema version is not supported" in str(error)
            return {"new_checkpoint_rejected": True, "schema": snapshot["$schemaVersion"]}
        raise AssertionError("Previous reader accepted the new checkpoint")
    result = await Runner.run(agent, "Synthetic case", run_config=RunConfig(tracing_disabled=True))
    snapshot = result.to_state().to_json()
    assert snapshot["$schemaVersion"] == "1.26"
    path.write_text(json.dumps(snapshot) + "\n")
    return {"ordinary_checkpoint_schema": snapshot["$schemaVersion"]}


async def check_branch() -> dict:
    with TemporaryDirectory() as directory:
        session = AdvancedSQLiteSession(
            session_id="fixture", db_path=Path(directory) / "chat.db", create_tables=True
        )
        first = [{"role": "user", "content": "first"}, {"role": "assistant", "content": "reply"}]
        try:
            await session.add_items(first)
            await session.add_items([{"role": "user", "content": "find this second turn"}])
            try:
                await session.create_branch_from_content("not found", "reusable")
            except ValueError:
                pass
            else:
                raise AssertionError("An absent match created a branch")
            assert await session.create_branch_from_content("second turn", "reusable") == "reusable"
            assert await session.get_items() == first
        finally:
            session.close()
    return {"matched_turn_copied": False, "prior_items": 2, "name_reused_after_miss": True}


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["current", "previous"])
    parser.add_argument("--checkpoint", required=True, type=Path)
    args = parser.parse_args()
    sdk = version("openai-agents")
    assert sdk == ("0.26.2" if args.mode == "current" else "0.26.1")
    result = {"sdk": sdk, "checkpoint": await compare_state_file(args.checkpoint, args.mode == "previous")}
    if args.mode == "current":
        result["approval_allow_default"] = await confirm_approval(True)
        result["approval_deny_default"] = await confirm_approval(False)
    else:
        output = AgentOutputSchema(RootModel[list[int]])
        assert output.json_schema()["required"] == ["response"]
        assert output.validate_json('{"response":[1,2]}').root == [1, 2]
        result["strict_root"] = {"wire": {"response": [1, 2]}, "python_root": [1, 2]}
        result["branch"] = await check_branch()
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
