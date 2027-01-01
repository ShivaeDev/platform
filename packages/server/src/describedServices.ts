import { Effect, Layer } from "effect";
import type { JobRegistration } from "@shivaedev/jobs/server/definition.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import type { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";
import { ModuleReplacements } from "#ModuleReplacements.ts";

export function describedModules({ modules = appModules([]), replacements }: AppDescription): Effect.Effect<DescribedModules, DuplicateModuleQueue> {
	return Effect.provideService(modules, ModuleReplacements, { layer: replacements ?? Layer.empty });
}

export const describedServices = Effect.fnUntraced(function* (
	app: AppDescription,
	modules: DescribedModules,
	jobs: readonly JobRegistration[],
	process: "seed" | "web" | "worker",
) {
	const replacements = Layer.mergeAll(Layer.empty, app.replacements ?? Layer.empty);
	const opened = Layer.mergeAll(yield* queuesOf(app, jobs), yield* directoryOf(app)).pipe(Layer.provideMerge(replacements));
	const services = Layer.mergeAll(Layer.empty, modules.services).pipe(
		// Below the services, so what they log and count while they stop is still written.
		Layer.provideMerge(Layer.provideMerge(Layer.mergeAll(yield* errorsOf(app), yield* usageOf(app)), opened)),
		Layer.merge(replacements),
	);
	if (app.jobs?.runIn !== process) {
		return services;
	}
	const { workerLayer } = yield* Effect.promise(() => import("@shivaedev/jobs/server/workerLayer.ts"));
	return workerLayer(jobs, { retired: modules.retiredJobs }).pipe(
		Layer.provide(Layer.mergeAll(Layer.empty, app.jobs.services ?? Layer.empty, replacements)),
		Layer.provideMerge(services),
	);
});

const queuesOf = Effect.fnUntraced(function* ({ jobs: described }: AppDescription, jobs: readonly JobRegistration[]) {
	if (described === undefined) {
		return Layer.empty;
	}
	const { pgBossLayer } = yield* Effect.promise(() => import("@shivaedev/jobs/server/service.ts"));
	const { queueLayer } = yield* Effect.promise(() => import("@shivaedev/jobs/server/queueLayer.ts"));
	return queueLayer(jobs).pipe(Layer.provideMerge(pgBossLayer({ ...described, max: described.maxConnections })));
});

const directoryOf = Effect.fnUntraced(function* ({ auth }: AppDescription) {
	if (auth === undefined) {
		return Layer.empty;
	}
	const { betterAuthOpenSessions } = yield* Effect.promise(() => import("@shivaedev/identity/server/better-auth/openSessions.ts"));
	const sessions = betterAuthOpenSessions(auth);
	if (auth.roles === undefined) {
		return sessions;
	}
	const { betterAuthUserDirectory } = yield* Effect.promise(() => import("@shivaedev/identity/server/better-auth/userDirectory.ts"));
	return Layer.merge(sessions, betterAuthUserDirectory({ ...auth, roles: auth.roles }));
});

const usageOf = Effect.fnUntraced(function* ({ auth }: AppDescription) {
	return auth?.roles === undefined ? Layer.empty : (yield* Effect.promise(() => import("#usageWriter.ts"))).usageWriter;
});

const errorsOf = Effect.fnUntraced(function* ({ auth, jobs }: AppDescription) {
	if (auth?.roles === undefined) {
		return Layer.empty;
	}
	const { errorWriter } = yield* Effect.promise(() => import("#errorWriter.ts"));
	return jobs === undefined ? errorWriter(Effect.void) : errorWriter((yield* Effect.promise(() => import("#MailNewErrors.ts"))).queueErrorMail);
});
