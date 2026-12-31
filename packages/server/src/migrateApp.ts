import { Effect, Layer } from "effect";
import type { AppDescription } from "#AppDescription.ts";
import { describedDatabase } from "#describedDatabase.ts";
import type { DescribedDatabaseLayer } from "#describedProcess.ts";
import { describedModules } from "#describedServices.ts";
import type { Part } from "#ModuleLayer.ts";
import { type HostGiven, redactedHost } from "#redactedHost.ts";
import type { WrongSetting } from "#WrongSetting.ts";

export function migrateApp<const TApp extends AppDescription>(
	app: TApp,
): Effect.Effect<
	void,
	Effect.Error<Extract<Part<TApp, "modules">, Effect.Effect<unknown, unknown, unknown>>> | Layer.Error<DescribedDatabaseLayer<TApp>> | WrongSetting,
	Exclude<Layer.Services<DescribedDatabaseLayer<TApp>>, HostGiven>
>;
export function migrateApp(app: AppDescription): Effect.Effect<void, unknown, unknown> {
	const migrated = redactedHost(app.sensitiveKeys, Layer.empty, () =>
		Layer.unwrap(Effect.flatMap(describedModules(app), (modules) => describedDatabase(app, modules, "migrate"))).pipe(
			Layer.tap(() => Effect.logInfo("Migrations applied")),
		),
	);
	return Layer.build(migrated).pipe(Effect.scoped, Effect.asVoid);
}
