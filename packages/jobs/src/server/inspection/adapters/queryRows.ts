import { makeCompiler } from "@effect/sql-pg/PgClient";
import { Effect } from "effect";
import type * as Statement from "effect/sql/Statement";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import type { PgBossOperation } from "#server/error.ts";
import { quotedSchema } from "#server/storedRows.ts";

const compiler = makeCompiler();

export const queryRows = Effect.fnUntraced(function* (operation: PgBossOperation, statement: (schema: string) => Statement.Fragment, queue?: string) {
	const { rows } = yield* callPgBoss(operation, queue, (client, schema) => {
		const [text, parameters] = compiler.compile(statement(quotedSchema(schema)), false);
		return client.getDb().executeSql(text, [...parameters]);
	});
	return rows;
});
