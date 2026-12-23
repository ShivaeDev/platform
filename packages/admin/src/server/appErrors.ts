import { DateTime, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import { errorKeys } from "#errors/keys.ts";
import { ErrorsRow } from "#errors/Row.ts";

export interface SeenError {
	readonly at: Date;
	readonly kind: string;
	readonly place: string | null;
	readonly reason: string;
	readonly requestId: string | null;
	readonly what: string;
}

export interface RepeatedError extends SeenError {
	readonly firstAt: Date;
	readonly times: number;
}

const { id: Id, place, what } = ErrorsRow.fields;
const Unmailed = Schema.Struct({ id: Id, place, what });

export const recordError = Effect.fn("AppErrors.recordError")(function* (error: RepeatedError) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`insert into app_errors (kind, what, place, reason, request_id, times, first_at, last_at)
		values (${error.kind}, ${error.what}, ${error.place}, ${error.reason}, ${error.requestId}, ${error.times}, ${error.firstAt}, ${error.at})
		on conflict (kind) do update set reason = excluded.reason, request_id = excluded.request_id,
			times = app_errors.times + excluded.times, last_at = greatest(app_errors.last_at, excluded.last_at)`;
	yield* invalidateOnCommit([errorKeys.list]);
}, transact());

export const listErrors = readSql(ErrorsRow)`
	select id, what, place, reason, request_id, times, first_at, last_at from app_errors order by last_at desc limit 100`;

export const forgetError = Effect.fn("AppErrors.forgetError")(function* (id: string) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`delete from app_errors where id = ${id}`;
});

export const forgetOldErrors = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const oldest = DateTime.toDateUtc(DateTime.subtract(yield* DateTime.now, { days: 30 }));
	const forgotten = yield* sql`delete from app_errors where last_at < ${oldest} returning id`;
	if (forgotten.length > 0) {
		yield* invalidateOnCommit([errorKeys.list]);
	}
}).pipe(transact());

export const unmailedErrors = readSql(Unmailed)`select id, what, place from app_errors where not mailed order by first_at, id`;

export const markMailed = Effect.fn("AppErrors.markMailed")(function* (ids: readonly string[]) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`update app_errors set mailed = true where ${sql.in("id", ids)}`;
});
