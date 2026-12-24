import { Config, Effect } from "effect";
import { isLocalDatabase } from "@shivaedev/identity/server/better-auth/isLocalDatabase.ts";
import type { AppDescription } from "#AppDescription.ts";
import { migrateApp } from "#migrateApp.ts";

// The seed refuses a database on another machine, so the migrations must not reach one before it does.
export const migratedSeed = Effect.fnUntraced(function* (app: AppDescription, seed: Effect.Effect<unknown, unknown>) {
	if (isLocalDatabase(yield* Config.Redacted("DATABASE_URL"))) {
		yield* migrateApp(app);
	}
	yield* seed;
});
