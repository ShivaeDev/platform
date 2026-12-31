import { Effect } from "effect";
import { SqlClient } from "effect/sql";

function rename(from: string, to: string) {
	return Effect.flatMap(SqlClient.SqlClient, (sql) => sql`alter table ${sql(from)} rename to ${sql(to)}`).pipe(Effect.orDie);
}

function without(table: string) {
	return Effect.acquireRelease(rename(table, "gone"), () => rename("gone", table));
}

export const hostCannotTellKinds = without("push_choices");

// Reading goes on, as while a host restarts between two answers.
export const hostKeepsNoChoices = Effect.acquireRelease(
	Effect.flatMap(SqlClient.SqlClient, (sql) => sql`alter table push_choices add constraint broken check (not wanted) not valid`).pipe(Effect.orDie),
	() => Effect.flatMap(SqlClient.SqlClient, (sql) => sql`alter table push_choices drop constraint broken`).pipe(Effect.orDie),
);
