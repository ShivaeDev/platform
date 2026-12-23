import { Context, Effect, Layer, Redacted, type Schema } from "effect";
import { SqlClient } from "effect/sql";
import { getRollbackPlans, PgBoss } from "pg-boss";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import type { QueueDefinition } from "#server/definition.ts";
import { pgBossSchema } from "#server/schema.ts";
import type { StoryPayload } from "#test/postgres/databaseEngine.ts";
import { type StartOptions, startRuntime } from "#test/postgres/engine.ts";
import { enqueueAs } from "#test/postgres/verbs.ts";
import { schemaKit } from "#test/schema/kit.ts";
import type { Registration } from "#test/workers.ts";

export function installed(schema = "pgboss") {
	return schemaKit.trait("database", `the jobs schema is installed into ${schema}`, (state) =>
		pgBossSchema({ schema }).apply.pipe(Effect.provideContext(state.services)),
	);
}

export function installedByPgBoss(schema: string) {
	return schemaKit.trait("database", `pg-boss installed ${schema} before Platform supplied dead-letter resolution`, (state) =>
		Effect.acquireUseRelease(
			Effect.sync(() => new PgBoss({ connectionString: Redacted.value(state.engine.url), schedule: false, schema, supervise: false })),
			(client) => Effect.promise(() => client.start()),
			(client) => Effect.promise(() => client.stop()),
		),
	);
}

export function ran(name: string, jobs: readonly Registration[], options: StartOptions) {
	return schemaKit.trait("runtime", `${name} ran the jobs runtime`, (state) => startRuntime(state.engine, name, jobs, options));
}

export function stopped(name: string) {
	return schemaKit.trait("afterwards", `${name} has stopped`, (state) =>
		Effect.suspend(() => {
			const runtime = state.engine.runtimes.get(name);
			state.engine.runtimes.delete(name);
			return runtime === undefined ? Effect.die(new Error(`${name} never started`)) : runtime.stop;
		}),
	);
}

export function rolledBackTo(schema: string, version: number) {
	return schemaKit.trait("afterwards", `the ${schema} schema was rolled back to version ${version}`, (state) =>
		Effect.acquireUseRelease(
			Effect.sync(
				() => new PgBoss({ connectionString: Redacted.value(state.engine.url), migrate: false, schedule: false, schema, supervise: false }),
			),
			(client) =>
				Effect.promise(async () => {
					await client.start();
					// Each rollback plan undoes one version, so step down from the installed one.
					const current = (await client.schemaVersion()) ?? version;
					for (const step of Array.from({ length: Math.max(current - version, 0) }, (_, index) => current - index)) {
						await client.getDb().executeSql(getRollbackPlans(schema, step));
					}
					// The installation just before this may have built its indexes only seconds ago, and pg-boss pauses between two rounds of builds.
					await client.getDb().executeSql(`UPDATE ${schema}.version SET bam_on = NULL`);
				}),
			(client) => Effect.promise(() => client.stop()),
		),
	);
}

export function announcedChanges(schema: string) {
	return schemaKit.trait("afterwards", `an earlier Platform release announced every job change in ${schema}`, (state) =>
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			yield* sql`CREATE FUNCTION ${sql(schema)}.${sql("effect_job_changed")}() RETURNS trigger LANGUAGE plpgsql AS $$
				BEGIN PERFORM pg_notify('jobs', COALESCE(NEW.name, OLD.name)); RETURN NULL; END $$`;
			yield* sql`CREATE TRIGGER effect_job_changed AFTER INSERT OR UPDATE OR DELETE ON ${sql(schema)}.job
				FOR EACH ROW EXECUTE FUNCTION ${sql(schema)}.${sql("effect_job_changed")}()`;
		}).pipe(Effect.provideContext(state.services)),
	);
}

export function upgradedTo(schema: string, version: number) {
	return schemaKit.trait("afterwards", `a newer release upgraded the ${schema} schema to version ${version}`, (state) =>
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			yield* sql`UPDATE ${sql(schema)}.${sql("version")} SET version = ${version}`;
		}).pipe(Effect.provideContext(state.services)),
	);
}

export const snapshotHeld = schemaKit.trait("afterwards", "an open snapshot holds back concurrent index builds", function* (state) {
	const snapshotServices = yield* Layer.build(postgresLayer(state.engine.url, { maxConnections: 1 }));
	const sql = Context.get(snapshotServices, SqlClient.SqlClient);
	const connection = yield* sql.reserve;
	yield* connection.executeRaw("BEGIN ISOLATION LEVEL REPEATABLE READ", []);
	yield* connection.executeRaw("SELECT txid_current()", []);
	const release = connection.executeRaw("ROLLBACK", []).pipe(Effect.orDie, Effect.asVoid);
	yield* Effect.addFinalizer(() => release);
	state.snapshot = release;
});

export function enqueuedBy<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	as: string,
	name: string,
) {
	return schemaKit.trait("jobs", `${name} enqueued ${as}`, (state) => enqueueAs(state.engine, name, queue, payload, { as }));
}
