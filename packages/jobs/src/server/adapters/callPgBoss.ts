import { Effect } from "effect";
import type { PgBoss as PgBossDriver } from "pg-boss";
import { type PgBossOperation, toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const callPgBoss = Effect.fnUntraced(function* <A>(
	operation: PgBossOperation,
	queue: string | undefined,
	call: (client: PgBossDriver, schema: string) => Promise<A>,
) {
	const { client, schema } = yield* PgBoss;
	return yield* Effect.tryPromise({ catch: (error) => toPgBossError(operation, error, queue), try: () => call(client, schema) });
});
