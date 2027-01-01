import { appTestDatabase } from "@shivaedev/test-kits/host/appTestDatabase.ts";
import { app } from "#server/app.ts";

// Gives each test a PostgreSQL database of its own, with the migrations of this app applied.
export const postgres = appTestDatabase(app);
