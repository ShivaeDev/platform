import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";

// Adds the tables of guest accounts and their sessions, created in ./migrations, to the modules of the app.
export const serverRegistration = { migrations: migrationsIn(import.meta.dirname) } satisfies AppModule;
