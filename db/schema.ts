// Intentionally empty by default.
// Add Drizzle tables here when the site actually needs a database.
// See examples/d1/db/schema.ts for an opt-in example.
import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';

export const learningState = sqliteTable('learning_state', {
  userId: text('user_id').notNull(),
  itemKey: text('item_key').notNull(),
  value: text('value_json').notNull(),
  revision: integer('revision').notNull(),
  mutationId: text('mutation_id').notNull(),
  updatedAt: text('updated_at').notNull(),
}, table => [primaryKey({ columns: [table.userId, table.itemKey] })]);
