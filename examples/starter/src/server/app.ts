import { mailerLayer } from "@shivaedev/email/server/mailerLayer.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { mailLook } from "#server/mailLook.ts";
import { postgresSettings } from "#server/postgresSettings.ts";

export const app = {
	auth: AppAuth,
	database: { migrationsTable: "app_migrations", settings: postgresSettings },
	jobs: { runIn: "worker", services: mailerLayer(mailLook) },
	modules: appModules(modules),
} satisfies AppDescription;
