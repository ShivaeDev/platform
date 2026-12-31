import { ConfigProvider, Effect, Redacted } from "effect";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { migrateApp } from "@shivaedev/server/migrateApp.ts";

export function storyMigration<const TApp extends AppDescription>(
	app: TApp,
	url: Redacted.Redacted<string>,
	env: Readonly<Record<string, string>> = {},
) {
	return migrateApp(app).pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(url), ...env } }))));
}
