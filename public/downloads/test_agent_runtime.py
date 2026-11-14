import tempfile
import unittest
from pathlib import Path
from agent_runtime import Principal, TicketService, BusinessError, run_scripted_agent


class BoundaryTests(unittest.TestCase):
    def setUp(self):
        self.svc = TicketService()
        self.actor = Principal('acme', 'u-1')
        self.args = {'order_id': 'A-100', 'title': 'Delivery issue'}

    def test_write_requires_review(self):
        with self.assertRaises(BusinessError):
            self.svc.create_ticket(self.actor, self.args, 'op-1')
        self.assertEqual(self.svc.db.execute('SELECT COUNT(*) FROM tickets').fetchone()[0], 0)

    def test_duplicate_operation_creates_one_ticket(self):
        self.svc.approve(self.actor, self.args, 'op-1')
        first = self.svc.create_ticket(self.actor, self.args, 'op-1')
        second = self.svc.create_ticket(self.actor, self.args, 'op-1')
        self.assertEqual(first['ticket_id'], second['ticket_id'])
        self.assertTrue(second['replayed'])
        self.assertEqual(self.svc.db.execute('SELECT COUNT(*) FROM tickets').fetchone()[0], 1)

    def test_receipt_survives_restart(self):
        with tempfile.TemporaryDirectory() as tmp:
            database = str(Path(tmp) / 'tickets.db')
            before = TicketService(database)
            before.approve(self.actor, self.args, 'op-1')
            ticket = before.create_ticket(self.actor, self.args, 'op-1')
            before.db.close()
            after = TicketService(database)
            self.assertEqual(after.create_ticket(self.actor, self.args, 'op-1')['ticket_id'], ticket['ticket_id'])
            after.db.close()

    def test_approval_does_not_cover_changed_arguments(self):
        self.svc.approve(self.actor, self.args, 'op-1')
        with self.assertRaises(BusinessError):
            self.svc.create_ticket(self.actor, {**self.args, 'title': 'Changed intent'}, 'op-1')

    def test_expired_review_is_rejected(self):
        self.svc.approve(self.actor, self.args, 'op-1', now=1000)
        with self.assertRaises(BusinessError):
            self.svc.create_ticket(self.actor, self.args, 'op-1', now=1300)

    def test_tenant_cannot_be_chosen_by_model(self):
        with self.assertRaises(BusinessError):
            self.svc.approve(self.actor, {**self.args, 'tenant': 'beta'}, 'op-1')
        with self.assertRaises(BusinessError):
            self.svc.approve(self.actor, {**self.args, 'order_id': 'B-200'}, 'op-1')

    def test_idempotency_key_cannot_change_intent(self):
        self.svc.approve(self.actor, self.args, 'op-1')
        self.svc.create_ticket(self.actor, self.args, 'op-1')
        changed = {**self.args, 'title': 'Different intent'}
        self.svc.approve(self.actor, changed, 'op-1')
        with self.assertRaises(BusinessError):
            self.svc.create_ticket(self.actor, changed, 'op-1')

    def test_loop_stops_at_budget(self):
        proposals = [{'type': 'tool_call', 'name': 'lookup', 'arguments': {}}] * 20
        result = run_scripted_agent(proposals, lambda name, args: {'ok': True}, max_steps=3)
        self.assertEqual(result['status'], 'budget_exceeded')
        self.assertEqual(len(result['trace']), 3)

    def test_observation_keeps_call_id(self):
        result = run_scripted_agent([
            {'type': 'tool_call', 'call_id': 'call-42', 'name': 'lookup', 'arguments': {}},
            {'type': 'final', 'text': 'Done'},
        ], lambda name, args: {'ok': True})
        self.assertEqual(result['trace'][0]['call_id'], 'call-42')
        self.assertEqual(result['status'], 'completed')


if __name__ == '__main__':
    unittest.main()
