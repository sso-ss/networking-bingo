CREATE TABLE `presence` (
	`participant_id` text NOT NULL,
	`client_id` text NOT NULL,
	`last_seen` integer NOT NULL,
	`sequence` integer NOT NULL,
	`connected` integer NOT NULL,
	PRIMARY KEY(`participant_id`, `client_id`),
	FOREIGN KEY (`participant_id`) REFERENCES `participants`(`id`) ON UPDATE no action ON DELETE no action
);
