import { Effect, Layer } from "effect";
import type { AppDescription } from "#AppDescription.ts";
import { appRelease } from "#appRelease.ts";
import { describedDatabase } from "#describedDatabase.ts";
import type { DescribedDatabaseLayer, HostGiven, Part } from "#describedProcess.ts";
import { describedModules } from "#describedServices.ts";
import { hostModels } from "#HostModels.ts";
import { hostCrypto } from "#hostCrypto.ts";
import { redactedHost } from "#redactedHost.ts";
import type { WrongSetting } from "#WrongSetting.ts";

export function migrateApp<const TApp extends AppDescription>(
	app: TApp,
): Effect.Effect<
	void,
	Effect.Error<Extract<Part<TApp, "modules">, Effect.Effect<unknown, unknown, unknown>>> | Layer.Error<DescribedDatabaseLayer<TApp>> | WrongSetting,
	Exclude<Layer.Services<DescribedDatabaseLayer<TApp>>, HostGiven>
>;
export function migrateApp(app: AppDescription): Effect.Effect<void, unknown, unknown> {
	const migrated = redactedHost({ config: { sensitiveKeys: app.sensitiveKeys ?? [] } }, () =>
		Layer.unwrap(
			Effect.gen(function* () {
				return (yield* describedDatabase(app, yield* describedModules(app), "migrate", yield* appRelease)).pipe(
					Layer.tap(() => Effect.logInfo("Migrations applied")),
				);
			}),
		),
	);
	return Layer.build(migrated.pipe(Layer.provide(Layer.merge(hostCrypto, hostModels())))).pipe(Effect.scoped, Effect.asVoid);
}
