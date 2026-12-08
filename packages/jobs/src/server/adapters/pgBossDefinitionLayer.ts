import { type Context, Effect, Exit, Layer, Scope } from "effect";
import { makeService } from "#server/adapters/makeService.ts";
import { registrationName } from "#server/adapters/register.ts";
import { registerReleasedJobs } from "#server/adapters/registerReleasedJobs.ts";
import type { JobRegistration, RegistrationRequirements } from "#server/definition.ts";
import type { PgBossError, PgBossQueueNamesError, PgBossQueueOptionsError } from "#server/error.ts";
import { operationsLayer } from "#server/operationsLayer.ts";
import { PgBoss } from "#server/PgBoss.ts";
import type { PgBossLayerOptions, PgBossService } from "#server/service.ts";
import { validateQueueNames } from "#server/validateQueueNames.ts";

export function pgBossDefinitionLayer<TIdentifier extends string, const TRegistrations extends readonly JobRegistration[]>(
	Service: Context.Service<TIdentifier, PgBossService>,
	options: PgBossLayerOptions<TRegistrations>,
	queueNames?: readonly string[],
): Layer.Layer<
	TIdentifier,
	PgBossError | PgBossQueueNamesError | PgBossQueueOptionsError,
	PgBoss | Exclude<RegistrationRequirements<TRegistrations>, TIdentifier>
>;
export function pgBossDefinitionLayer<TIdentifier extends string, R>(
	Service: Context.Service<TIdentifier, PgBossService>,
	options: PgBossLayerOptions<readonly JobRegistration<R>[]>,
	queueNames?: readonly string[],
) {
	return Layer.unwrap(
		Effect.map(Effect.context<Exclude<R, TIdentifier>>(), (dependencies) =>
			Layer.effect(
				Service,
				Effect.gen(function* () {
					yield* validateQueueNames(options.jobs, queueNames);
					const acquired = yield* PgBoss;
					const workerScope = yield* Scope.make();
					const services = yield* Layer.build(operationsLayer(options.jobs.map(registrationName)));
					const service = yield* makeService().pipe(Effect.provide(services));
					yield* Effect.addFinalizer(() => Scope.close(workerScope, Exit.void));
					yield* registerReleasedJobs(acquired.client, options.jobs, acquired.schema, acquired.stop, options.retired).pipe(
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
