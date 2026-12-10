"""Measure Runner model input and SQLite history with synthetic items and no model API."""
import asyncio
import json
from importlib.metadata import version
from pathlib import Path
from tempfile import TemporaryDirectory

from agents import Agent, RunConfig, Runner, SQLiteSession, SessionSettings
from agents.testing import ScriptedModel, assistant_message


def complete_recent_turns(history, new_input):
    if not history:
        return new_input
    for index, item in enumerate(history):
        if item.get("role") == "user":
            return history[index:] + new_input
    raise ValueError("The retrieved history does not contain a user turn.")


def saved_turn(label):
    return [
        {"role": "user", "content": f"Find order {label}"},
        {"type": "reasoning", "id": f"rs_{label}", "summary": []},
        {"type": "function_call", "name": "lookup_order", "call_id": label, "arguments": "{}"},
        {"type": "function_call_output", "call_id": label, "output": "delivered"},
        {"role": "assistant", "content": f"Order {label} was delivered"},
    ]


async def run_fixture(directory, name, saved, limit, callback, expected):
    session = SQLiteSession(name, Path(directory) / "history.db")
    try:
        if saved:
            await session.add_items(saved)
        model = ScriptedModel([[assistant_message("Done")]])
        agent = Agent(name="fixture", model=model)
        config = RunConfig(
            tracing_disabled=True,
            session_settings=SessionSettings(limit=limit),
            session_input_callback=callback,
        )
        try:
            result = await Runner.run(agent, "Show latest status", run_config=config, session=session)
        except ValueError as exc:
            assert expected is None and str(exc) == "The retrieved history does not contain a user turn."
            assert not model.calls and await session.get_items() == saved
            return {"model_calls": 0, "stored_items": len(saved), "error": str(exc)}
        assert expected is not None and result.final_output == "Done"
        sent = model.calls[0].input
        assert sent[:-1] == expected, (sent, expected)
        assert sent[-1]["role"] == "user" and sent[-1]["content"] == "Show latest status"
        after = await session.get_items()
        assert after[:len(saved)] == saved and len(after) == len(saved) + 2
        return {"model_calls": len(model.calls), "first_sent_kind": sent[0].get("type", sent[0].get("role")),
                "sent_count": len(sent), "stored_before": len(saved), "stored_after": len(after)}
    finally:
        session.close()


async def main():
    sdk = version("openai-agents")
    assert sdk in ("0.26.2", "0.27.0")
    saved = saved_turn("A") + saved_turn("B")
    with TemporaryDirectory() as directory:
        rows = {
            "default_slice": await run_fixture(directory, "default", saved, 7, None, saved[-6:]),
            "drop_initial_fragment": await run_fixture(directory, "trim", saved, 7, complete_recent_turns, saved[-5:]),
            "reject_without_user": await run_fixture(directory, "reject", saved, 4, complete_recent_turns, None),
            "empty_history": await run_fixture(directory, "empty", [], 4, complete_recent_turns, []),
        }
    print(json.dumps({"sdk": sdk, "scope": "ScriptedModel, temporary SQLite, no API or tracing transport", "cases": rows}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
