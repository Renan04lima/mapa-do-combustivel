CREATE TABLE `fuel_prices` (
	`id` integer PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`city` text,
	`region` text,
	`fuel_type` text NOT NULL,
	`average_price` real NOT NULL,
	`min_price` real,
	`max_price` real,
	`week_start` text NOT NULL,
	`week_end` text NOT NULL,
	`data_source` text DEFAULT 'ANP',
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP',
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP'
);
--> statement-breakpoint
CREATE TABLE `gas_stations` (
	`id` integer PRIMARY KEY NOT NULL,
	`cnpj` text NOT NULL,
	`name` text NOT NULL,
	`brand` text,
	`address` text,
	`city` text NOT NULL,
	`state` text NOT NULL,
	`zip_code` text,
	`latitude` real,
	`longitude` real,
	`phone` text,
	`is_active` integer DEFAULT 1,
	`data_source` text DEFAULT 'ANP',
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP',
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP'
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gas_stations_cnpj_unique` ON `gas_stations` (`cnpj`);