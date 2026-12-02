SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "hub_coordinators" DROP COLUMN "bank_name";--> statement-breakpoint
ALTER TABLE "hub_coordinators" DROP COLUMN "bank_branch";--> statement-breakpoint
ALTER TABLE "hub_coordinators" DROP COLUMN "bank_account_number";--> statement-breakpoint
ALTER TABLE "hub_coordinators" DROP COLUMN "bank_account_name";--> statement-breakpoint
ALTER TABLE "hub_coordinators" DROP COLUMN "kra";
