import { Effect } from "effect";
import type { SqlClient } from "effect/sql";
import type { Fragment } from "effect/sql/Statement";

export function uniqueTable(prefix: string) {
	return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export function ownTable(sql: SqlClient.SqlClient, name: string, columns: Fragment) {
	return Effect.acquireRelease(sql`create table ${sql(name)} (${columns})`, () => Effect.orDie(sql`drop table if exists ${sql(name)}`));
}
