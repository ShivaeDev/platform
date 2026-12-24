import { Effect, Schema } from "effect";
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
	yield* sql`delete from app_errors where last_at < ${error.at}::timestamptz - interval '30 days'`;
	const returned = yield* sql`update app_errors set mailed = false
		where kind = ${error.kind} and mailed and last_at < ${error.at}::timestamptz - interval '7 days' returning id`;
	const [stored] = yield* sql`insert into app_errors (kind, what, place, reason, request_id, times, first_at, last_at)
		values (${error.kind}, ${error.what}, ${error.place}, ${error.reason}, ${error.requestId}, ${error.times}, ${error.firstAt}, ${error.at})
		on conflict (kind) do update set reason = excluded.reason, request_id = excluded.request_id,
			times = app_errors.times + excluded.times, last_at = greatest(app_errors.last_at, excluded.last_at)
		returning times`;
	yield* invalidateOnCommit([errorKeys.list]);
	return { isNews: returned.length > 0 || stored?.times === error.times };
}, transact());

// The error's row, from the request or the browser report in which it happened last.
export const errorOfRequest = Effect.fn("AppErrors.errorOfRequest")(function* (requestId: string) {
	const [error] = yield* readSql(Schema.Struct({ id: Id }))`select id from app_errors where request_id = ${requestId}`;
	return error?.id;
});

export const listErrors = readSql(ErrorsRow)`
	select id, what, place, reason, request_id, times, first_at, last_at from app_errors order by last_at desc limit 100`;

export const forgetError = Effect.fn("AppErrors.forgetError")(function* (id: string) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`delete from app_errors where id = ${id}`;
});

export const unmailedErrors = readSql(Unmailed)`select id, what, place from app_errors where not mailed order by first_at, id`;

export const markMailed = Effect.fn("AppErrors.markMailed")(function* (ids: readonly string[]) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`update app_errors set mailed = true where ${sql.in("id", ids)}`;
});
