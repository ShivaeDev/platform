import { Duration, Effect, Option, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator, SqlClient } from "effect/sql";
import { advisoryXactLock } from "#advisoryXactLock.ts";
import { migrationLock } from "#migrationLock.ts";
import { RELEASE_COMPONENT, recordPostgresRelease } from "#postgresRelease.ts";
import { runSchemaComponent, type SchemaComponent } from "#SchemaComponent.ts";
import { transact } from "#transact.ts";

export interface PostgresMigrationOptions<R, E = never> {
	readonly components?: readonly SchemaComponent<R, E>[];
	readonly loader: Migrator.Loader<R>;
	readonly lockTimeout?: Duration.Input | undefined;
	readonly release?: string;
	readonly table?: string;
}

const migrate = Migrator.make({});

export const migratePostgres = Effect.fn("Sql.migratePostgres")(function* <R, E = never>({
	loader,
	components = [],
	table = "effect_sql_migrations",
	lockTimeout = "5 seconds",
	release,
}: PostgresMigrationOptions<R, E>) {
	const sql = yield* SqlClient.SqlClient;
	// A migration that started later wins, however long each one takes.
	const recordRelease =
		release === undefined
			? undefined
			: yield* sql`select clock_timestamp()::text as "startedAt"`.withoutTransform.pipe(
					Effect.flatMap(Schema.decodeUnknownEffect(Schema.Tuple([Schema.Struct({ startedAt: Schema.String })]))),
					Effect.map(([{ startedAt }]) => recordPostgresRelease(release, table, startedAt)),
				);
	const current = [...(yield* loader)].sort(([left], [right]) => left - right);
	const shared = current.flatMap(([id, name], index) => {
		const [earlierId, earlierName] = current[index - 1] ?? [];
		return earlierId === id ? [`${id}_${earlierName} and ${id}_${name}`] : [];
	});
	if (shared.length > 0) {
		return yield* new Migrator.MigrationError({
			kind: "Duplicates",
			message: `Migrations share a number: ${shared.join("; ")}. Give each its own number`,
		});
	}
	const extendedLock = components.length > 0 || release !== undefined;
	const millis = Duration.toMillis(lockTimeout);
	const timeout = millis === Number.POSITIVE_INFINITY ? "0" : `${Math.max(1, Math.ceil(millis))}ms`;
	if (extendedLock) {
		yield* migrationLock(table, timeout);
	}
	const available = yield* Effect.serviceOption(Reactivity.Reactivity);
	const reactivity = Option.isSome(available) ? available.value : yield* Reactivity.make;
	const appliedMigrations = yield* Effect.gen(function* () {
		yield* sql`select set_config('lock_timeout', ${timeout}, true)`;
		if (!extendedLock) {
			yield* advisoryXactLock(`effect_sql_migrations:${table}`).pipe(Effect.catchTag("AdvisoryLockOutsideTransaction", Effect.die));
		}
		yield* sql`create table if not exists ${sql(table)} (
  migration_id integer primary key,
  created_at timestamp with time zone not null default now(),
  name text not null
)`;
		const applied = yield* sql`select migration_id as id, name from ${sql(table)}`.withoutTransform.pipe(
			Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Schema.Struct({ id: Schema.Int, name: Schema.String })))),
		);
		const appliedNames = new Map(applied.map(({ id, name }) => [id, name]));
		const latest = applied.reduce((max, { id }) => Math.max(max, id), 0);
		const missing = current.filter(([id]) => id <= latest && !appliedNames.has(id));
		if (missing.length > 0) {
			return yield* Effect.fail(
				new Migrator.MigrationError({
					kind: "BadState",
					message: `Migrations missing from the ledger at or below latest applied id ${latest}: ${missing.map(([id]) => id).join(", ")}`,
				}),
			);
		}
		for (const [id, name] of current) {
			const recorded = appliedNames.get(id);
			if (recorded !== undefined && recorded !== name) {
				return yield* Effect.fail(
					new Migrator.MigrationError({
						kind: "BadState",
						message: `Migration ${id} is recorded as ${JSON.stringify(recorded)} but loaded as ${JSON.stringify(name)}`,
					}),
				);
			}
		}
		return yield* migrate({ loader: Effect.succeed(current), table });
	}).pipe(transact(), Effect.provideService(Reactivity.Reactivity, reactivity));
	for (const component of components) {
		yield* runSchemaComponent(component.name, component.apply);
	}
	if (recordRelease !== undefined) {
		yield* runSchemaComponent(RELEASE_COMPONENT, recordRelease);
	}
	return appliedMigrations;
}, Effect.scoped);
