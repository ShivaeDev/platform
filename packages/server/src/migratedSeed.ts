import { Config, ConfigProvider, Effect, Layer } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { isLocalDatabase } from "@shivaedev/identity/server/better-auth/isLocalDatabase.ts";
import { NonLocalSeedDatabase } from "@shivaedev/identity/server/better-auth/NonLocalSeedDatabase.ts";
import type { AppDescription } from "#AppDescription.ts";
import { describedHost } from "#describedHost.ts";
import { migrateApp } from "#migrateApp.ts";

// A seed writes only to a local database, so it may default what a deployment must be told, such as PUBLIC_URL.
const development = ConfigProvider.fromUnknown({ "NODE_ENV": "development" });

// It refuses a database on another machine before anything reaches one. appCommands proves that the app has what its seed needs.
export function migratedSeed(app: AppDescription, seed: Effect.Effect<unknown, unknown, unknown>): Effect.Effect<void, unknown>;
export function migratedSeed(app: AppDescription, seed: Effect.Effect<unknown, unknown, unknown>): Effect.Effect<void, unknown, unknown> {
	return migrateAndFill(app, seed);
}

const migrateAndFill = Effect.fnUntraced(function* (app: AppDescription, seed: Effect.Effect<unknown, unknown, unknown>) {
	if (!isLocalDatabase(yield* Config.Redacted("DATABASE_URL"))) {
		return yield* new NonLocalSeedDatabase();
	}
	yield* migrateApp(app);
	const seeded = describedHost(app, "seed", () => Effect.succeed(Layer.effectDiscard(seed)));
	yield* Layer.build(seeded).pipe(Effect.scoped, Effect.provideService(ProcessConfigProvider, development));
});
