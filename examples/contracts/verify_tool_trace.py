"""Measure delivery of a synthetic function call ID to an in-process trace processor."""
import asyncio
import json
from importlib.metadata import version

from agents import Agent, RunConfig, Runner, function_tool, set_trace_processors
from agents.testing import ScriptedModel, assistant_message, function_call
from agents.tracing import FunctionSpanData, TracingProcessor


class TraceRecorder(TracingProcessor):
    def __init__(self):
        self.events = []
        self.exported = []

    def on_trace_start(self, trace):
        pass

    def on_trace_end(self, trace):
        pass

    def on_span_start(self, span):
        if isinstance(span.span_data, FunctionSpanData):
            self.events.append(("start", span.span_id))

    def on_function_tool_call_id(self, span, call_id):
        self.events.append(("call", span.span_id, call_id))

    def on_span_end(self, span):
        if isinstance(span.span_data, FunctionSpanData):
            self.events.append(("end", span.span_id))
            self.exported.append(span.export())

    def shutdown(self):
        pass

    def force_flush(self):
        pass


async def run_fixture(enabled):
    recorder = TraceRecorder()
    set_trace_processors([recorder])

    @function_tool
    def status(order: str) -> str:
        """Return synthetic status."""
        return "sample-result"

    model = ScriptedModel([
        [function_call("status", {"order": "sample-order"}, call_id="call_fixture")],
        [assistant_message("Done")],
    ])
    await Runner.run(
        Agent(name="fixture", model=model, tools=[status]),
        "Look up the synthetic order",
        run_config=RunConfig(tracing_disabled=not enabled, trace_include_sensitive_data=False),
    )
    if not enabled:
        assert not recorder.events
        return {"events": 0}
    assert [event[0] for event in recorder.events] == ["start", "call", "end"]
    assert len({event[1] for event in recorder.events}) == 1
    assert recorder.events[1][2] == "call_fixture"
    exported = json.dumps(recorder.exported)
    assert all(value not in exported for value in ("call_fixture", "sample-order", "sample-result"))
    return {"events": ["start", "call", "end"], "same_span": True,
            "call_id_in_callback": True, "call_id_or_tool_payload_in_span_export": False}


async def main():
    sdk = version("openai-agents")
    assert sdk == "0.27.0"
    print(json.dumps({"sdk": sdk, "scope": "In-process processor and synthetic function tool",
                      "enabled_redacted": await run_fixture(True), "disabled": await run_fixture(False)}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
