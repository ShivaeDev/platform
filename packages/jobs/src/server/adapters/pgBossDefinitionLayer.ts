import { type Context, Effect, Exit, Layer, Scope } from "effect";
import { registerReleasedJobs } from "#server/adapters/registerReleasedJobs.ts";
import type { JobRegistration, RegistrationRequirements } from "#server/definition.ts";
import type { PgBossError, PgBossQueueOptionsError } from "#server/error.ts";
import { makeService } from "#server/makeService.ts";
import { maskingLogs } from "#server/maskingLogs.ts";
import { PgBoss } from "#server/PgBoss.ts";
import type { PgBossLayerOptions, PgBossService } from "#server/service.ts";

export function pgBossDefinitionLayer<TIdentifier extends string, const TRegistrations extends readonly JobRegistration[]>(
	Service: Context.Service<TIdentifier, PgBossService>,
	options: PgBossLayerOptions<TRegistrations>,
): Layer.Layer<TIdentifier, PgBossError | PgBossQueueOptionsError, PgBoss | Exclude<RegistrationRequirements<TRegistrations>, TIdentifier>>;
export function pgBossDefinitionLayer<TIdentifier extends string, R>(
	Service: Context.Service<TIdentifier, PgBossService>,
	options: PgBossLayerOptions<readonly JobRegistration<R>[]>,
) {
	return Layer.unwrap(
		Effect.map(Effect.context<Exclude<R, TIdentifier>>(), (dependencies) =>
			Layer.effect(
				Service,
				Effect.gen(function* () {
					const acquired = yield* PgBoss;
					const workerScope = yield* Scope.make();
					const service = yield* makeService;
					yield* Effect.addFinalizer(() => Scope.close(workerScope, Exit.void));
					yield* registerReleasedJobs(acquired.client, options.jobs, acquired.schema, options.retired).pipe(
						maskingLogs,
						Effect.provideService(Scope.Scope, workerScope),
						Effect.provideService(Service, service),
						Effect.provide(dependencies),
					);
					return service;
				}),
			),
		),
	);
}
