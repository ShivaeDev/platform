import { Config, Effect, Layer, Option, type Redacted } from "effect";
import { mailerLayer } from "@shivaedev/email/server/mailerLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerHost } from "@shivaedev/server/workerHost.ts";
import { databaseOptions } from "#server/databaseOptions.ts";
import { serverModules } from "#server/modules.ts";
import type { PoolSizes } from "#server/PoolSizes.ts";

export function applicationWorker<R = never, E = never, TRequirements = never>(config?: {
	readonly poolSizes?: PoolSizes;
	readonly databaseUrl?: Redacted.Redacted<string>;
	readonly replacements?: Layer.Layer<R, E, TRequirements>;
}) {
	return Layer.unwrap(
		Effect.gen(function* () {
			const configuredRelease = yield* Config.option(Config.String("RAILWAY_GIT_COMMIT_SHA"));
			const replacements = config?.replacements ?? Layer.empty;
			const modules = yield* serverModules(replacements);
			const database = databaseOptions(config?.databaseUrl, modules.migrations, "wait", config?.poolSizes?.sql);
			const jobs = pgBossLayer({ connectionString: config?.databaseUrl, max: config?.poolSizes?.jobs }).pipe(Layer.provideMerge(replacements));
			const services = modules.services.pipe(Layer.provideMerge(jobs));
			return workerHost({
				...modules,
				...database,
				migrations: { ...database.migrations, ...Option.match(configuredRelease, { onNone: () => ({}), onSome: (release) => ({ release }) }) },
				services,
				workers: modules.workers.pipe(Layer.provide(Layer.merge(mailerLayer(), replacements))),
			});
		}),
	);
}
