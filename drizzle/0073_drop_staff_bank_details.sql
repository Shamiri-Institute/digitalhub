SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "clinical_leads" DROP COLUMN "bank_name";--> statement-breakpoint
ALTER TABLE "clinical_leads" DROP COLUMN "bank_branch";--> statement-breakpoint
ALTER TABLE "clinical_leads" DROP COLUMN "bank_account_name";--> statement-breakpoint
ALTER TABLE "clinical_leads" DROP COLUMN "bank_account_number";--> statement-breakpoint
ALTER TABLE "clinical_leads" DROP COLUMN "kra";--> statement-breakpoint
ALTER TABLE "supervisors" DROP COLUMN "bank_name";--> statement-breakpoint
ALTER TABLE "supervisors" DROP COLUMN "bank_branch";--> statement-breakpoint
ALTER TABLE "supervisors" DROP COLUMN "bank_account_name";--> statement-breakpoint
ALTER TABLE "supervisors" DROP COLUMN "bank_account_number";--> statement-breakpoint
ALTER TABLE "supervisors" DROP COLUMN "kra";
