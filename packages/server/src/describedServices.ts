import { Effect, Layer } from "effect";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { ModuleReplacements } from "#ModuleReplacements.ts";

export function describedModules({ modules, replacements }: AppDescription) {
	return modules === undefined ? Effect.undefined : Effect.provideService(modules, ModuleReplacements, { layer: replacements ?? Layer.empty });
}

export const describedServices = Effect.fnUntraced(function* (app: AppDescription, modules: DescribedModules | undefined, process: "web" | "worker") {
	// Better Auth and pg-boss are optional, so only a process whose description has both loads them.
	const sweep =
		app.auth === undefined || app.jobs === undefined ? undefined : (yield* Effect.promise(() => import("#sessionSweep.ts"))).sessionSweep(app.auth);
	const replacements = Layer.mergeAll(Layer.empty, app.replacements ?? Layer.empty);
	const client =
		app.jobs === undefined
			? Layer.empty
			: (yield* Effect.promise(() => import("@shivaedev/jobs/server/service.ts"))).pgBossLayer({ ...app.jobs, max: app.jobs.maxConnections });
	const jobs = Layer.mergeAll(Layer.empty, client).pipe(Layer.provideMerge(replacements));
	const services = Layer.mergeAll(Layer.empty, modules?.services ?? Layer.empty).pipe(Layer.provideMerge(jobs), Layer.merge(replacements));
	return app.jobs?.runIn === process
		? Layer.mergeAll(sweep ?? Layer.empty, modules?.workers ?? Layer.empty).pipe(
				Layer.provide(Layer.mergeAll(Layer.empty, app.jobs.services ?? Layer.empty, replacements)),
				Layer.provideMerge(services),
			)
		: services;
});
