import { Effect, Layer } from "effect";
import type { AppDescription } from "#AppDescription.ts";
import { appRelease } from "#appRelease.ts";
import { describedDatabase } from "#describedDatabase.ts";
import type { DescribedDatabaseLayer, HostGiven, LayerPart, Part } from "#describedProcess.ts";
import { describedModules } from "#describedServices.ts";
import { hostModels } from "#HostModels.ts";
import { hostCrypto } from "#hostCrypto.ts";
import { hostPreflight } from "#hostPreflight.ts";
import { hostSensitiveKeys } from "#hostSensitiveKeys.ts";
import { redactedHost } from "#redactedHost.ts";
import type { WrongSetting } from "#WrongSetting.ts";

type Preflight<TApp> = LayerPart<TApp, "preflight">;

export function migrateApp<const TApp extends AppDescription>(
	app: TApp,
): Effect.Effect<
	void,
	| Effect.Error<Extract<Part<TApp, "modules">, Effect.Effect<unknown, unknown, unknown>>>
	| Layer.Error<DescribedDatabaseLayer<TApp> | Preflight<TApp>>
	| WrongSetting,
	| Exclude<Layer.Services<Preflight<TApp>>, HostGiven>
	| Exclude<Layer.Services<DescribedDatabaseLayer<TApp>>, HostGiven | Layer.Success<Preflight<TApp>>>
>;
export function migrateApp(app: AppDescription): Effect.Effect<void, unknown, unknown> {
	const masked = { config: { sensitiveKeys: app.sensitiveKeys ?? [] } };
	const migrated = redactedHost(masked, () =>
		Layer.unwrap(
			Effect.gen(function* () {
				return describedDatabase(app, yield* describedModules(app), "migrate", yield* appRelease).pipe(
					Layer.tap(() => Effect.logInfo("Migrations applied")),
				);
			}),
		),
	).pipe(Layer.provide(hostPreflight(app.preflight, hostSensitiveKeys(masked))));
	return Layer.build(migrated.pipe(Layer.provide(Layer.merge(hostCrypto, hostModels())))).pipe(Effect.scoped, Effect.asVoid);
}
