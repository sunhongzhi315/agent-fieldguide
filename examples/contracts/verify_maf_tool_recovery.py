"""Validate completed-tool replay with a local provider double and synthetic work."""

import asyncio
from importlib.metadata import version
import json

from agent_framework import Agent, AgentSession, BaseChatClient, ChatResponse, ChatResponseUpdate, Content, FunctionInvocationLayer, Message, ResponseStream, tool


class FixtureClient(FunctionInvocationLayer, BaseChatClient):
    def __init__(self):
        super().__init__()
        self.requests = []

    async def _inner_get_response(self, *, messages, stream, options, **kwargs):
        self.requests.append([
            (item.type, getattr(item, "call_id", None))
            for message in messages
            for item in message.contents
        ])
        count = len(self.requests)
        if count == 2:
            raise RuntimeError("fixture stops after the tool ran")
        if count == 1:
            content = Content.from_function_call("ticket-count-1", "count_tickets", arguments={})
        elif count == 3:
            content = Content.from_text("Three synthetic tickets")
        else:
            raise AssertionError("Unexpected additional model call")

        if stream:
            async def updates():
                yield ChatResponseUpdate(role="assistant", contents=[content], response_id=f"result-{count}")
            return ResponseStream(updates(), finalizer=ChatResponse.from_updates)
        return ChatResponse(messages=[Message("assistant", [content])], response_id=f"result-{count}")


async def check(stream: bool):
    performed = []

    @tool(name="count_tickets", approval_mode="never_require")
    def count_tickets() -> str:
        """Return the synthetic ticket count."""
        performed.append("count_tickets")
        return "3"

    client = FixtureClient()
    agent = Agent(client=client, tools=[count_tickets])
    session = agent.create_session()

    async def run(prompt, chosen_session):
        if stream:
            return "".join([item.text or "" async for item in agent.run(prompt, session=chosen_session, stream=True)])
        return (await agent.run(prompt, session=chosen_session)).text

    try:
        await run("Count the sample tickets", session)
    except RuntimeError as error:
        assert str(error) == "fixture stops after the tool ran"
    else:
        raise AssertionError("Expected the provider failure")
    assert performed == ["count_tickets"]
    restored = AgentSession.from_dict(json.loads(json.dumps(session.to_dict())))
    answer = await run(None, restored)
    last = [item for item in client.requests[-1] if item[1]=="ticket-count-1"]
    assert answer == "Three synthetic tickets"
    assert last == [("function_call","ticket-count-1"),("function_result","ticket-count-1")], last
    assert performed == ["count_tickets"]
    return {"stream":stream,"tool_executions":len(performed),"retry_tool_pair":last,"final_answer":answer}


async def main():
    release = version("agent-framework-core")
    assert release == "1.28.0"
    print(json.dumps({"agent_framework_core":release,"cases":[await check(False),await check(True)],
                      "scope":"synthetic tool and local provider double, serialized session, no real backend or network"},indent=2))


if __name__ == "__main__":
    asyncio.run(main())
