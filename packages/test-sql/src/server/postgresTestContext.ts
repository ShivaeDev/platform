import { Clock, Context, Effect, Exit, Layer, type Redacted, Scope, Tracer } from "effect";
import { Statement } from "effect/sql";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { PostgresTestDatabase, type PostgresTestDatabaseService } from "#server/database.ts";
import { databaseCleanup } from "#server/databaseCleanup.ts";
import { database } from "#server/databases.ts";
import type { PostgresTestOptions } from "#server/postgres.ts";
import { makeStatementGate } from "#server/statementGate.ts";
import { stopWaitingForDisk } from "#server/stopWaitingForDisk.ts";

function runLoader<E, R>(
	loader: Effect.Effect<unknown, E, R> | ((url: Redacted.Redacted<string>) => Effect.Effect<unknown, E, R>),
	url: Redacted.Redacted<string>,
) {
	return typeof loader === "function" ? loader(url) : loader;
}

const template = Effect.fnUntraced(function* <E, R, TFixtures>(
	options: PostgresTestOptions<E, R, TFixtures>,
	release: (name: string) => Effect.Effect<unknown>,
) {
	const made = yield* database(options.url, release, undefined, options);
	yield* Effect.scoped(
		Effect.gen(function* () {
			const services = yield* Layer.build(postgresLayer(made.url, options));
			const initialize = options.initialize;
			if (initialize === undefined) {
				yield* migratePostgres(options.migrations).pipe(Effect.provideContext(services));
			} else {
				yield* initialize(made.url).pipe(Effect.provideContext(services));
			}
			if (options.fixtures !== undefined) {
				yield* runLoader(options.fixtures, made.url).pipe(Effect.provideContext(services));
			}
		}),
	);
	return made.name;
});

// A template outlives the Layer that made it, so the spec files that share a worker migrate once. The next run drops what this process leaves.
export function keptTemplate<E = never, R = never, TFixtures = never>(options: PostgresTestOptions<E, R, TFixtures>) {
	let kept: string | undefined;
	return Effect.fnUntraced(function* (release: (name: string) => Effect.Effect<unknown>) {
		if (kept === undefined) {
			const scope = yield* Scope.make();
			kept = yield* template(options, release).pipe(
				Effect.provideService(Scope.Scope, scope),
				Effect.onError((cause) => Scope.close(scope, Exit.failCause(cause))),
			);
		}
		return kept;
	});
}

export const postgresTestContext = Effect.fnUntraced(function* <E = never, R = never, TFixtures = never>(
	options: PostgresTestOptions<E, R, TFixtures>,
	prepared: ReturnType<typeof keptTemplate<E, R, TFixtures>>,
) {
	yield* stopWaitingForDisk(options.url, options);
	const { awaitCleanup, release } = yield* databaseCleanup(options.url, options);
	const migrated = options.prepare === false ? undefined : yield* prepared(release);
	const shared = yield* database(options.url, release, migrated, options);
	const services = yield* Layer.build(postgresLayer(shared.url, options));
	const isolation = Effect.fnUntraced(function* (url: Redacted.Redacted<string>) {
		const statements = yield* makeStatementGate;
		return Context.make(PostgresTestDatabase, { awaitCleanup, clone, isolated, statements, url }).pipe(
			Context.add(Statement.CurrentTransformer, statements.transformer),
			// Under its own tracer Effect gives an HTTP request no span on the server, and the gate could not tell whose statements follow. A copy gets one.
			Context.add(Tracer.Tracer, { ...Tracer.nativeTracer }),
		);
	});
	const clone: PostgresTestDatabaseService["clone"] = (source) =>
		Effect.gen(function* () {
			const target = yield* database(options.url, release, source === "empty" ? undefined : migrated, options);
			const context = yield* Layer.build(
				postgresLayer(target.url, options).pipe(Layer.provide(Layer.succeed(Clock.Clock, Clock.Clock.defaultValue()))),
			);
			return Context.merge(context, yield* isolation(target.url));
		});
	const isolated = clone("migrated");
	return Context.merge(services, yield* isolation(shared.url));
});
