import { Jobs } from "@shivaedev/admin/Jobs.ts";
import { RegisteredQueues } from "@shivaedev/admin/server/RegisteredQueues.ts";
import { Users } from "@shivaedev/admin/Users.ts";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
import { foundationWorker } from "#server/foundationWorker.ts";

export const serverRegistration = {
	...foundationWorker,
	admin: [Jobs, Users, Sessions],
	migrations: { ...migrationsIn(import.meta.dirname), components: [pgBossSchema()] },
	services: RegisteredQueues.layer,
} satisfies AppModule;
