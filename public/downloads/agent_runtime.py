"""Offline learning example: model proposals cross a deterministic service boundary.

Python 3.11+. No API calls. SQLite stores example tickets and idempotency receipts.
The approve() method represents a trusted human-review endpoint; production must
authenticate reviewers, enforce their permissions, and protect approval records.
Sources: function calling, OWASP BOLA/Excessive Agency, AWS idempotent APIs.
"""
from dataclasses import dataclass
import hashlib
import json
import sqlite3
import time


@dataclass(frozen=True)
class Principal:
    tenant: str
    user: str


class BusinessError(Exception):
    pass


class TicketService:
    def __init__(self, database=':memory:'):
        self.db = sqlite3.connect(database)
        self.db.execute('''CREATE TABLE IF NOT EXISTS tickets (
          id INTEGER PRIMARY KEY, tenant TEXT NOT NULL, actor TEXT NOT NULL,
          operation_id TEXT NOT NULL, payload_hash TEXT NOT NULL,
          title TEXT NOT NULL, order_id TEXT NOT NULL,
          UNIQUE(tenant, actor, operation_id))''')
        self.approvals = {}
        # Synthetic records for the exercise. Production uses an authorized DB query.
        self.orders = {('acme', 'A-100'): 'delivered', ('beta', 'B-200'): 'pending'}

    def validate(self, principal, arguments):
        if not isinstance(arguments, dict) or set(arguments) != {'order_id', 'title'}:
            raise BusinessError('schema: only order_id and title are allowed')
        if any(not isinstance(v, str) or not v.strip() for v in arguments.values()):
            raise BusinessError('schema: nonempty strings required')
        if len(arguments['title']) > 120:
            raise BusinessError('schema: title too long')
        if (principal.tenant, arguments['order_id']) not in self.orders:
            raise BusinessError('order not found or inaccessible')
        payload = {'tenant': principal.tenant, 'actor': principal.user, **arguments}
        return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()

    def approve(self, principal, arguments, operation_id, *, now=None):
        if not isinstance(operation_id, str) or not operation_id.strip():
            raise BusinessError('operation_id required')
        digest = self.validate(principal, arguments)
        issued = time.time() if now is None else now
        self.approvals[(principal.tenant, principal.user, operation_id)] = (digest, issued + 300)

    def create_ticket(self, principal, arguments, operation_id, *, now=None):
        digest = self.validate(principal, arguments)
        key = (principal.tenant, principal.user, operation_id)
        # A receipt for an already committed operation can be safely replayed.
        existing = self.db.execute(
            'SELECT id, payload_hash FROM tickets WHERE tenant=? AND actor=? AND operation_id=?', key
        ).fetchone()
        if existing:
            if existing[1] != digest:
                raise BusinessError('idempotency key reused for a different payload')
            return {'ticket_id': existing[0], 'replayed': True}
        approval = self.approvals.get(key)
        current = time.time() if now is None else now
        if not approval or approval[0] != digest or approval[1] <= current:
            raise BusinessError('matching unexpired human approval required')
        # SQLite uniqueness is the final deduplication boundary. This example is
        # sequential; production also needs concurrent conflict handling/reconciliation.
        with self.db:
            cursor = self.db.execute(
                'INSERT INTO tickets(tenant,actor,operation_id,payload_hash,title,order_id) VALUES(?,?,?,?,?,?)',
                (*key, digest, arguments['title'], arguments['order_id'])
            )
        return {'ticket_id': cursor.lastrowid, 'replayed': False}


def run_scripted_agent(proposals, dispatch, max_steps=6):
    """A scripted policy replaces the LLM; this verifies control flow only."""
    trace = []
    for step, proposal in enumerate(proposals):
        if step >= max_steps:
            return {'status': 'budget_exceeded', 'trace': trace}
        if proposal.get('type') == 'final':
            return {'status': 'completed', 'answer': proposal.get('text', ''), 'trace': trace}
        if proposal.get('type') != 'tool_call':
            return {'status': 'invalid_proposal', 'trace': trace}
        try:
            observation = dispatch(proposal['name'], proposal['arguments'])
        except BusinessError as error:
            observation = {'error': str(error)}
        trace.append({'call_id': proposal.get('call_id'), 'observation': observation})
    return {'status': 'incomplete', 'trace': trace}


if __name__ == '__main__':
    service = TicketService()
    actor = Principal('acme', 'u-1')
    args = {'order_id': 'A-100', 'title': 'Delivery issue'}
    service.approve(actor, args, 'request-1')
    print(service.create_ticket(actor, args, 'request-1'))
    print(service.create_ticket(actor, args, 'request-1'))
