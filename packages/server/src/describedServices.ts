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
	const deleted = app.jobs === undefined ? Layer.empty : (yield* Effect.promise(() => import("#deletedRows.ts"))).deletedRows;
	const replacements = Layer.mergeAll(Layer.empty, app.replacements ?? Layer.empty);
	const client =
		app.jobs === undefined
			? Layer.empty
			: (yield* Effect.promise(() => import("@shivaedev/jobs/server/service.ts"))).pgBossLayer({ ...app.jobs, max: app.jobs.maxConnections });
	const jobs = Layer.mergeAll(client, yield* directoryOf(app)).pipe(Layer.provideMerge(replacements));
	const errors = yield* errorsOf(app, process);
	const usage = yield* usageOf(app);
	const services = Layer.mergeAll(Layer.empty, modules?.services ?? Layer.empty).pipe(
		// Below the services, so what they log and count while they stop is still written.
		Layer.provideMerge(Layer.provideMerge(Layer.mergeAll(errors.writer, usage), jobs)),
		Layer.merge(replacements),
	);
	return app.jobs?.runIn === process
		? Layer.mergeAll(sweep ?? Layer.empty, deleted, errors.mail, modules?.workers ?? Layer.empty).pipe(
				Layer.provide(Layer.mergeAll(Layer.empty, app.jobs.services ?? Layer.empty, replacements)),
				Layer.provideMerge(services),
			)
		: services;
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

const errorsOf = Effect.fnUntraced(function* ({ auth, jobs }: AppDescription, process: "web" | "worker") {
	if (auth?.roles === undefined) {
		return { mail: Layer.empty, writer: Layer.empty };
	}
	const { errorWriter } = yield* Effect.promise(() => import("#errorWriter.ts"));
	if (jobs === undefined) {
		return { mail: Layer.empty, writer: errorWriter(Effect.void) };
	}
	const { errorMailQueue, queueErrorMail } = yield* Effect.promise(() => import("#errorMailQueue.ts"));
	const writer = Layer.provide(errorWriter(queueErrorMail), errorMailQueue);
	if (jobs.runIn !== process) {
		return { mail: Layer.empty, writer };
	}
	const { errorMail } = yield* Effect.promise(() => import("#errorMail.ts"));
	return { mail: errorMail({ ...auth, roles: auth.roles }), writer };
});
