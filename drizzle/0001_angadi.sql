-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
-- mydesignnexus
CREATE TABLE `activity` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`user_id` int,
	`kind` varchar(80) NOT NULL,
	`message` text NOT NULL,
	`entity_type` varchar(80),
	`entity_id` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activity_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `auth_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`platform_role` enum('seller','admin') NOT NULL DEFAULT 'seller',
	`failed_logins` int NOT NULL DEFAULT 0,
	`locked_until` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `auth_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `auth_accounts_user_id_unique` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `carts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`token` varchar(64) NOT NULL,
	`items` json NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `carts_id` PRIMARY KEY(`id`),
	CONSTRAINT `carts_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `collection_products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`collection_id` int NOT NULL,
	`product_id` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `collection_products_id` PRIMARY KEY(`id`),
	CONSTRAINT `collection_products_unique` UNIQUE(`collection_id`,`product_id`)
);
--> statement-breakpoint
CREATE TABLE `collections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`image_path` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `collections_id` PRIMARY KEY(`id`),
	CONSTRAINT `collections_org_slug_unique` UNIQUE(`org_id`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `conversations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`channel` enum('instagram_dm','instagram_comment','whatsapp') NOT NULL,
	`customer_handle` varchar(180) NOT NULL,
	`last_message_at` timestamp NOT NULL DEFAULT (now()),
	`status` varchar(40) NOT NULL DEFAULT 'open',
	`simulated` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `conversations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`phone` varchar(32) NOT NULL,
	`name` varchar(180) NOT NULL,
	`addresses` json NOT NULL,
	`tags` json NOT NULL,
	`orders_count` int NOT NULL DEFAULT 0,
	`delivered_count` int NOT NULL DEFAULT 0,
	`notes` text,
	`consent_at` timestamp,
	`opted_out` boolean NOT NULL DEFAULT false,
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`),
	CONSTRAINT `customers_org_phone_unique` UNIQUE(`org_id`,`phone`)
);
--> statement-breakpoint
CREATE TABLE `integrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int,
	`kind` varchar(80) NOT NULL,
	`status` varchar(40) NOT NULL DEFAULT 'connected',
	`simulated` boolean NOT NULL DEFAULT true,
	`settings` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integrations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('staff') NOT NULL DEFAULT 'staff',
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`used_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invites_id` PRIMARY KEY(`id`),
	CONSTRAINT `invites_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`org_id` int NOT NULL,
	`role` enum('seller_owner','staff') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `memberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `memberships_user_org_unique` UNIQUE(`user_id`,`org_id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`conversation_id` int NOT NULL,
	`direction` enum('inbound','outbound') NOT NULL,
	`body` text NOT NULL,
	`product_id` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `order_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`from_status` varchar(40),
	`to_status` varchar(40) NOT NULL,
	`by_user_id` int,
	`note` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `order_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`customer_id` int NOT NULL,
	`number` varchar(40) NOT NULL,
	`items` json NOT NULL,
	`subtotal` int NOT NULL,
	`delivery_fee` int NOT NULL,
	`cod_fee` int NOT NULL,
	`discount` int NOT NULL DEFAULT 0,
	`total` int NOT NULL,
	`payment_method` enum('upi_direct','cod','simulated') NOT NULL,
	`payment_status` enum('awaiting','buyer_says_paid','paid','refunded_noted') NOT NULL DEFAULT 'awaiting',
	`upi_reference` varchar(120),
	`status` enum('new','confirmed','packed','shipped','delivered','cancelled','returned','rto') NOT NULL DEFAULT 'new',
	`token_hash` varchar(64) NOT NULL,
	`buyer_confirmed_at` timestamp,
	`notes` text,
	`source` enum('storefront','whatsapp','instagram','manual') NOT NULL DEFAULT 'storefront',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_token_hash_unique` UNIQUE(`token_hash`),
	CONSTRAINT `orders_org_number_unique` UNIQUE(`org_id`,`number`)
);
--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_name` varchar(180) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`legal_name` varchar(180),
	`whatsapp_number` varchar(32) NOT NULL,
	`upi_id` varchar(180),
	`upi_qr_path` varchar(500),
	`accent_colour` varchar(16) NOT NULL DEFAULT '#B0174E',
	`logo_path` varchar(500),
	`pickup_address` json NOT NULL,
	`gstin` varchar(32),
	`languages` json NOT NULL,
	`policies` json NOT NULL,
	`delivery` json NOT NULL,
	`watermark_on` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizations_id` PRIMARY KEY(`id`),
	CONSTRAINT `organizations_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `outbox` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int,
	`kind` varchar(80) NOT NULL,
	`recipient` varchar(320) NOT NULL,
	`payload` json NOT NULL,
	`status` varchar(40) NOT NULL DEFAULT 'queued',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `outbox_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `password_resets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`used_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `password_resets_id` PRIMARY KEY(`id`),
	CONSTRAINT `password_resets_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `pincodes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`pincode` varchar(6) NOT NULL,
	`office` varchar(180) NOT NULL,
	`district` varchar(120) NOT NULL,
	`state` varchar(120) NOT NULL,
	`delivery` boolean NOT NULL DEFAULT true,
	CONSTRAINT `pincodes_id` PRIMARY KEY(`id`),
	CONSTRAINT `pincodes_pincode_unique` UNIQUE(`pincode`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`title` varchar(220) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`images` json NOT NULL,
	`price_paise` int NOT NULL,
	`mrp_paise` int NOT NULL,
	`details` json NOT NULL,
	`status` enum('draft','active','archived') NOT NULL DEFAULT 'active',
	`short_code` varchar(24) NOT NULL,
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_org_slug_unique` UNIQUE(`org_id`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `reply_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`body_en` text NOT NULL,
	`body_kn` text NOT NULL,
	`body_hi` text NOT NULL,
	`trigger_keywords` json NOT NULL,
	`link_target` varchar(220),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reply_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `angadi_seed_versions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`version` int NOT NULL,
	`applied_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `angadi_seed_versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `angadi_seed_versions_version_unique` UNIQUE(`version`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`last_seen_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `shipments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`courier` varchar(100),
	`tracking_number` varchar(120),
	`tracking_url` varchar(500),
	`label_path` varchar(500),
	`provider` enum('manual','shiprocket_simulated') NOT NULL DEFAULT 'manual',
	`status` varchar(40) NOT NULL DEFAULT 'pending',
	`shipped_at` timestamp,
	`delivered_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `shipments_id` PRIMARY KEY(`id`),
	CONSTRAINT `shipments_order_id_unique` UNIQUE(`order_id`)
);
--> statement-breakpoint
CREATE TABLE `variants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`options` json NOT NULL,
	`sku` varchar(80) NOT NULL,
	`price_paise` int,
	`stock` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `variants_id` PRIMARY KEY(`id`),
	CONSTRAINT `variants_sku_unique` UNIQUE(`sku`)
);
