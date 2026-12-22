import { NodeServices } from "@effect/platform-node";
import * as PgClient from "@effect/sql-pg/PgClient";
import { Clock, Deferred, Effect, Exit, Layer, Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type WatchedClock, watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { WorkerHost } from "#server/adapters/processOwner.ts";
import { databaseId } from "#server/databaseOwner.ts";
import { cleanupVerbs } from "#test/cleanupVerbs.ts";
import { createDatabaseEngine, type DatabaseEngine } from "#test/databaseEngine.ts";
import { adminUrl, testDatabase } from "#test/postgres.ts";
import { withCatalogClock } from "#test/withCatalogClock.ts";

export interface CleanupEngine {
	readonly cleanupClock: WatchedClock;
	clone: string;
	readonly cloneScope: Scope.Closeable;
	crashed: { readonly shared: string; readonly all: readonly string[] };
	readonly engine: DatabaseEngine;
	readonly firstDropAttempt: Deferred.Deferred<string>;
	otherHost: string;
	readonly roleScope: Scope.Closeable;
}

// Every test worker that starts on a host drops what crashed workers of that host left, so each story is a host of its own.
function withOwnHost<A, E, R>(story: Effect.Effect<A, E, R>) {
	return withCatalogClock(story).pipe(Effect.provideServiceEffect(WorkerHost, databaseId));
}

export const cleanup = storyKit({
	around: withOwnHost,
	clock: "test",
	create: () =>
		Effect.gen(function* () {
			const clock = yield* TestClock.make();
			const cleanupClock = yield* watchedClock.pipe(Effect.provideService(Clock.Clock, clock));
			const roleScope = yield* Effect.acquireRelease(Scope.make(), (scope) => Scope.close(scope, Exit.void));
			const engine = yield* createDatabaseEngine;
			const cloneScope = yield* Effect.acquireRelease(Scope.make(), (scope) => Scope.close(scope, Exit.void));
			const firstDropAttempt = yield* Deferred.make<string>();
			const state: CleanupEngine = {
				cleanupClock,
				clone: "",
				cloneScope,
				crashed: { all: [], shared: "" },
				engine,
				firstDropAttempt,
				otherHost: "",
				roleScope,
			};
			return state;
		}),
	inspect: ({ clone, crashed, otherHost }) => ({ clone, crashed, otherHost }),
	layer: Layer.mergeAll(PgClient.layer({ url: adminUrl }).pipe(Layer.provideMerge(Reactivity.layer)), NodeServices.layer),
	name: "database cleanup",
	runIf: testDatabase,
	stages: ["configuration", "run", "activity"],
	verbs: cleanupVerbs,
});
