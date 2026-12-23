import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";

export const serverRegistration = {
	migrations: migrationsIn(import.meta.dirname),
} satisfies AppModule;
