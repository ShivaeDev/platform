import { appTestDatabase } from "@shivaedev/test-kits/host/appTestDatabase.ts";
import { app } from "#server/app.ts";

export const postgres = appTestDatabase(app);
