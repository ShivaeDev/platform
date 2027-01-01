import { Duration, Effect, Option } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator, SqlClient } from "effect/sql";
import { advisoryXactLock } from "#advisoryXactLock.ts";
import { appliedMigrations } from "#appliedMigrations.ts";
import { MIGRATIONS_TABLE } from "#migration.ts";
import { migrationLock } from "#migrationLock.ts";
import { runSchemaComponent, type SchemaComponent } from "#SchemaComponent.ts";
import { transact } from "#transact.ts";

export interface PostgresMigrationOptions<R, E = never> {
	readonly components?: readonly SchemaComponent<R, E>[];
	readonly loader: Migrator.Loader<R>;
	readonly lockTimeout?: Duration.Input | undefined;
	readonly table?: string;
}

const migrate = Migrator.make({});

function refused(message: string) {
	return new Migrator.MigrationError({ kind: "BadState", message });
}

export const migratePostgres = Effect.fn("Sql.migratePostgres")(function* <R, E = never>({
	loader,
	components = [],
	table = MIGRATIONS_TABLE,
	lockTimeout = "5 seconds",
}: PostgresMigrationOptions<R, E>) {
	const sql = yield* SqlClient.SqlClient;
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
	const extendedLock = components.length > 0;
	const millis = Duration.toMillis(lockTimeout);
	const timeout = millis === Number.POSITIVE_INFINITY ? "0" : `${Math.max(1, Math.ceil(millis))}ms`;
	if (extendedLock) {
		yield* migrationLock(table, timeout);
	}
	const available = yield* Effect.serviceOption(Reactivity.Reactivity);
	const reactivity = Option.isSome(available) ? available.value : yield* Reactivity.make;
	const newlyApplied = yield* Effect.gen(function* () {
		yield* sql`select set_config('lock_timeout', ${timeout}, true)`;
		if (!extendedLock) {
			yield* advisoryXactLock(`effect_sql_migrations:${table}`);
		}
		yield* sql`create table if not exists ${sql(table)} (
  migration_id integer primary key,
  created_at timestamp with time zone not null default now(),
  name text not null
)`;
		const applied = yield* appliedMigrations(table);
		const latest = Math.max(0, ...applied.keys());
		const missing = current.filter(([id]) => id <= latest && !applied.has(id));
		if (missing.length > 0) {
			return yield* refused(`Migrations missing from the ledger at or below latest applied id ${latest}: ${missing.map(([id]) => id).join(", ")}`);
		}
		const renamed = current.find(([id, name]) => applied.has(id) && applied.get(id) !== name);
		if (renamed !== undefined) {
			const [id, name] = renamed;
			return yield* refused(
				`Migration ${id} is recorded as ${JSON.stringify(applied.get(id))} but loaded as ${JSON.stringify(name)}. The database belongs to another app or branch: give this one a DATABASE_URL of its own, or empty a local one with pnpm db:setup --fresh`,
			);
		}
		return yield* migrate({ loader: Effect.succeed(current), table });
	}).pipe(transact(), Effect.provideService(Reactivity.Reactivity, reactivity));
	for (const component of components) {
		yield* runSchemaComponent(component.name, component.apply);
	}
	return newlyApplied;
}, Effect.scoped);
