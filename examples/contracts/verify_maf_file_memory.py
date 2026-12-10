"""Check 1.26.0 file-memory scopes using the public context provider and a temp store."""
import asyncio
import json
from importlib.metadata import version
from pathlib import Path
from tempfile import TemporaryDirectory
import warnings

from agent_framework import AgentSession, FileMemoryProvider, FileSystemAgentFileStore, MemoryFileStore, SessionContext


async def tools_for(store, session_id, scope=None):
    session = AgentSession(session_id=session_id)
    context = SessionContext(session_id=session_id, input_messages=[])
    provider = FileMemoryProvider(store, scope=scope)
    await provider.before_run(agent=None, session=session, context=context, state={})
    return {tool.name: tool for tool in context.tools}


async def main():
    release = version("agent-framework-core")
    assert release == "1.26.0"
    with TemporaryDirectory() as directory:
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always", DeprecationWarning)
            MemoryFileStore(Path(directory) / "legacy", owner_state_key="user")
        assert any(issubclass(w.category, DeprecationWarning) for w in caught)

        store = FileSystemAgentFileStore(Path(directory) / "new")
        default_a = await tools_for(store, "session-a")
        default_b = await tools_for(store, "session-b")
        shared_a = await tools_for(store, "session-a", "tenant-one:user-a")
        shared_b = await tools_for(store, "session-b", "tenant-one:user-a")
        other = await tools_for(store, "session-c", "tenant-two:user-a")
        filename = {"file_name": "preference.md"}
        marker = "synthetic blue preference"
        invoke = {"skip_parsing": True}
        await default_a["file_memory_write"].invoke(arguments={**filename, "content": marker}, **invoke)
        assert marker in await default_a["file_memory_read"].invoke(arguments=filename, **invoke)
        assert marker not in await default_b["file_memory_read"].invoke(arguments=filename, **invoke)
        await shared_a["file_memory_write"].invoke(arguments={**filename, "content": marker}, **invoke)
        assert marker in await shared_b["file_memory_read"].invoke(arguments=filename, **invoke)
        assert marker not in await other["file_memory_read"].invoke(arguments=filename, **invoke)
    print(json.dumps({"version": release, "legacy_store_deprecation_warning": True,
                      "default_sessions_isolated": True, "explicit_scope_shared": True,
                      "different_tenant_scopes_isolated": True,
                      "scope": "public hooks and injected tools, temporary local files, no model or legacy data migration"}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
