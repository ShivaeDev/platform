import { Effect, Layer } from "effect";
import { betterAuthOpenSessions } from "@shivaedev/identity/server/better-auth/openSessions.ts";
import type { JobRegistration } from "@shivaedev/jobs/server/definition.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";

export const describedServices = Effect.fnUntraced(function* (
	app: AppDescription,
	modules: DescribedModules,
	jobs: readonly JobRegistration[],
	process: "seed" | "web" | "worker",
) {
	const replacements = Layer.mergeAll(Layer.empty, app.replacements ?? Layer.empty);
	const queues = queueLayer(jobs).pipe(Layer.provideMerge(pgBossLayer({ ...app.jobs, max: app.jobs.maxConnections })));
	const opened = Layer.mergeAll(queues, yield* directoryOf(app)).pipe(Layer.provideMerge(replacements));
	const services = Layer.mergeAll(Layer.empty, modules.services).pipe(
		// Below the services, so what they log and count while they stop is still written.
		Layer.provideMerge(Layer.provideMerge(yield* writersOf(app), opened)),
		Layer.merge(replacements),
	);
	return app.jobs.runIn === process
		? workerLayer(jobs, { retired: modules.retiredJobs }).pipe(
				Layer.provide(Layer.mergeAll(Layer.empty, app.jobs.services ?? Layer.empty, replacements)),
				Layer.provideMerge(services),
			)
		: services;
});

const directoryOf = Effect.fnUntraced(function* ({ auth }: AppDescription) {
	const sessions = betterAuthOpenSessions(auth);
	if (auth.roles === undefined) {
		return sessions;
	}
	const { betterAuthUserDirectory } = yield* Effect.promise(() => import("@shivaedev/identity/server/better-auth/userDirectory.ts"));
	return Layer.merge(sessions, betterAuthUserDirectory({ ...auth, roles: auth.roles }));
});

// Only an app with roles has an admin area that shows what these write.
const writersOf = Effect.fnUntraced(function* ({ auth }: AppDescription) {
	if (auth.roles === undefined) {
		return Layer.empty;
	}
	const { errorWriter } = yield* Effect.promise(() => import("#errorWriter.ts"));
	const { usageWriter } = yield* Effect.promise(() => import("#usageWriter.ts"));
	return Layer.merge(errorWriter, usageWriter);
});
