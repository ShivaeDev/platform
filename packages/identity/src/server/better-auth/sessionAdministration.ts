import { DateTime, Effect, Option, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { namesAsStored } from "#server/better-auth/namesAsStored.ts";
import { tableNames } from "#server/better-auth/tableNames.ts";
import { withoutGuests } from "#server/better-auth/withoutGuests.ts";
import { providerFailure } from "#server/providerFailure.ts";
import { type SessionList, type SessionListInput, SignedInSession } from "#signedInSessions.ts";

export const listSessions = Effect.fn("Identity.listSessions")(function* (input: typeof SessionListInput.Type) {
	const sql = yield* SqlClient.SqlClient;
	const { session, user } = yield* tableNames;
	const people = yield* withoutGuests(user, "u.");
	const now = DateTime.toDateUtc(yield* DateTime.now);
	const page = yield* keysetPage({
		after: input.cursor,
		cursorFor: ({ id, lastActivityAt }: typeof SignedInSession.Type) => ({ id, lastActivityAt }),
		limit: input.limit,
		orderBy: [{ column: sql`s.${sql(session.updatedAt)}`, direction: "desc", value: (cursor) => DateTime.formatIso(cursor.lastActivityAt) }],
		read: ({ limit, orderBy, seek }) =>
			readSql(SignedInSession)`select s.id, s.${sql(session.createdAt)} as "startedAt", s.${sql(session.updatedAt)} as "lastActivityAt",
					s.${sql(session.expiresAt)} as "expiresAt",
					json_build_object('id', u.id, 'name', u.${sql(user.name)}, 'email', u.${sql(user.email)}) as "user"
					from ${sql(session.table)} s join ${sql(user.table)} u on u.id = s.${sql(session.userId)}
					where s.${sql(session.expiresAt)} > ${now} and ${people} and ${seek}
					order by ${orderBy} limit ${limit}`,
		tieBreaker: { column: sql`s.id`, direction: "desc", value: (cursor) => cursor.id },
	}).pipe(Effect.catch(providerFailure));
	const list: SessionList = { next: page.next, sessions: page.rows };
	return list;
}, namesAsStored);

export const revokeSession = Effect.fn("Identity.revokeSession")(function* (id: string) {
	const sql = yield* SqlClient.SqlClient;
	const { session } = yield* tableNames;
	const remove = SqlSchema.findOneOption({
		execute: (sessionId) => sql`delete from ${sql(session.table)} where id = ${sessionId} returning id`,
		Request: Schema.String,
		Result: Schema.Struct({ id: Schema.String }),
	});
	const removed = yield* remove(id).pipe(Effect.catch(providerFailure));
	if (Option.isNone(removed)) {
		return yield* new NotFound({ message: "This session has already ended." });
	}
}, namesAsStored);
