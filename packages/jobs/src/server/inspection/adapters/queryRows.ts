import { makeCompiler } from "@effect/sql-pg/PgClient";
import { Effect } from "effect";
import type * as Statement from "effect/sql/Statement";
import { type PgBossOperation, toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { quotedSchema } from "#server/storedRows.ts";

const compiler = makeCompiler();

export const queryRows = Effect.fnUntraced(function* (operation: PgBossOperation, statement: (schema: string) => Statement.Fragment, queue?: string) {
	const { client, schema } = yield* PgBoss;
	const [text, parameters] = compiler.compile(statement(quotedSchema(schema)), false);
	const { rows } = yield* Effect.tryPromise({
		catch: (error) => toPgBossError(operation, error, queue),
		try: () => client.getDb().executeSql(text, [...parameters]),
	});
	return rows;
});
