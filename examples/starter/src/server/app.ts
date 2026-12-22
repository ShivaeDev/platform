import { mailerLayer } from "@shivaedev/email/server/mailerLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { serverModules } from "#server/modules.ts";
import { postgresSettings } from "#server/postgresSettings.ts";

export const app = {
	database: { migrationsTable: "app_migrations", settings: postgresSettings },
	jobs: { client: pgBossLayer({ migrate: false, stop: { timeout: 65_000 } }), runIn: "worker", services: mailerLayer() },
	modules: serverModules,
} satisfies AppDescription;
