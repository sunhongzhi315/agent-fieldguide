CREATE TABLE `learning_state` (
	`user_id` text NOT NULL,
	`item_key` text NOT NULL,
	`value_json` text NOT NULL,
	`revision` integer NOT NULL,
	`mutation_id` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `item_key`)
);
