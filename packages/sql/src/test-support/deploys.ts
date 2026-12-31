import { Deferred, Effect, Predicate } from "effect";
import type { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { migratePostgres, type PostgresMigrationOptions } from "#migrations.ts";
import { sqlScript } from "#sqlScript.ts";
import { deployFiles } from "#test/migrationFiles.ts";
import { attempt } from "#test/outcome.ts";
import { sqlStory } from "#test/sqlStory.ts";

// Each migration by the name of its file, and the SQL it runs.
export type Migrations = Readonly<Record<string, string>>;
export type DeployOptions = Omit<PostgresMigrationOptions<SqlClient.SqlClient, SqlError | Error>, "loader">;

export function component(name: string, apply: Effect.Effect<unknown, Error>) {
	return { apply, name, pending: Effect.undefined };
}

// A component that a deploy stays in until it may go on.
const slowComponent = Effect.fnUntraced(function* () {
	const entered = yield* Deferred.make<void>();
	const mayGoOn = yield* Deferred.make<void>();
	return {
		component: component("slow", Effect.andThen(Deferred.succeed(entered, undefined), Deferred.await(mayGoOn))),
		entered: Deferred.await(entered),
		goOn: Deferred.succeed(mayGoOn, undefined),
	};
});

export const deploys = sqlStory({ name: "deploys", repositories: Effect.all({}), tables: "", verbs: { deploy, deployFiles, slowComponent } });

export function loaderOf(migrations: Migrations) {
	return Effect.succeed(
		Object.entries(migrations).map(([file, text]) => {
			const [id, ...name] = file.split("_");
			return [Number(id), name.join("_"), Effect.succeed(sqlScript(text))] as const;
		}),
	);
}

function deploy(migrations: Migrations, options: DeployOptions = {}) {
	return Effect.map(attempt(migratePostgres({ ...options, loader: loaderOf(migrations) })), (applied) =>
		Predicate.isString(applied) ? applied : applied.map(([id, name]) => `${id}_${name}`),
	);
}
