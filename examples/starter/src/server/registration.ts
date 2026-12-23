import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";

export const serverRegistration = {
	migrations: { ...migrationsIn(import.meta.dirname), components: [pgBossSchema()] },
} satisfies AppModule;
