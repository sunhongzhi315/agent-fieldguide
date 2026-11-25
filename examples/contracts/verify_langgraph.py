"""Run the same reset/replay contract against two installed LangGraph releases."""
import argparse
import importlib.metadata
import json
import pickle
import sys
from pathlib import Path

from langchain_core.messages import AIMessage, HumanMessage, RemoveMessage
from langgraph.channels import DeltaChannel
from langgraph.graph.message import REMOVE_ALL_MESSAGES, _messages_delta_reducer

def contents(messages):
    return [m.content for m in messages]

old = HumanMessage(content='old', id='h0')
dropped = HumanMessage(content='dropped', id='h1')
kept = AIMessage(content='kept', id='a1')
writes = [[dropped], [RemoveMessage(id=REMOVE_ALL_MESSAGES), kept]]

def batch_reset():
    result = contents(_messages_delta_reducer([old], writes))
    assert result == ['kept'], result
    return result

def sequential_reset():
    state = [old]
    for write in writes:
        state = _messages_delta_reducer(state, [write])
    result = contents(state)
    assert result == ['kept'], result
    return result

def null_checkpoint_replay():
    channel = DeltaChannel(_messages_delta_reducer, list).from_checkpoint(None)
    channel.replay_writes([('task', 'messages', [kept])])
    result = contents(channel.get())
    assert result == ['kept'], result
    return result

def saved_snapshot_replay():
    # Trusted local fixture only: pickle is not used for arbitrary uploaded input.
    historical = pickle.dumps([old])
    channel = DeltaChannel(_messages_delta_reducer, list).from_checkpoint(pickle.loads(historical))
    channel.replay_writes([('task-1', 'messages', writes[0]), ('task-2', 'messages', writes[1])])
    current = contents(channel.get())
    assert current == ['kept'], current
    assert contents(pickle.loads(historical)) == ['old']
    return {'current': current, 'historical_fixture': ['old']}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--expect-bug', action='store_true')
    args = parser.parse_args()
    records = []
    for name, case in [('batch_reset', batch_reset), ('sequential_reset', sequential_reset), ('null_checkpoint_replay', null_checkpoint_replay), ('snapshot_replay_and_history_boundary', saved_snapshot_replay)]:
        try:
            observed = case()
            records.append({'case': name, 'passed': True, 'observed': observed})
        except Exception as error:
            records.append({'case': name, 'passed': False, 'error_type': type(error).__name__, 'error': str(error)})
    result = {
        'version': importlib.metadata.version('langgraph'), 'python': sys.version.split()[0],
        'scope': 'Actual installed LangGraph reducer and DeltaChannel with synthetic messages and local serialized snapshot. Not a production checkpointer, crash process, model call or data deletion test.',
        'passed': sum(r['passed'] for r in records), 'total': len(records), 'records': records,
    }
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps(result, ensure_ascii=False))
    expected = result['passed'] == 0 if args.expect_bug else result['passed'] == result['total']
    raise SystemExit(0 if expected else 1)

if __name__ == '__main__':
    main()
