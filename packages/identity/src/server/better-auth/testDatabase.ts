import { DateTime, Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";

const StoredSession = Schema.Struct({ expiresAt: Schema.DateTimeUtcFromDate, id: Schema.String });
const RoleColumn = Schema.Struct({ default: Schema.NullOr(Schema.String), nullable: Schema.String, type: Schema.String });
const SessionOwner = Schema.Struct({ email: Schema.String, id: Schema.String, ipAddress: Schema.NullOr(Schema.String), userId: Schema.String });
const UserRole = Schema.Struct({ email: Schema.String, role: Schema.NullOr(Schema.String) });
const UserAccount = Schema.Struct({ email: Schema.String, id: Schema.String, name: Schema.String });

function decodedRows<TRow extends Schema.Constraint, E>(Result: TRow, statement: Effect.Effect<readonly unknown[], E>) {
	return SqlSchema.findAll({ execute: () => statement, Request: Schema.Void, Result })(undefined);
}

export const authTestDatabase = Effect.gen(function* () {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const readSessions = SqlSchema.findAll({
		execute: (userId) => sql`select id, "expiresAt" from "session" where "userId" = ${userId} order by id`,
		Request: Schema.String,
		Result: StoredSession,
	});
	return {
		addPermissionsColumn: sql`alter table "user" add column permissions jsonb`.pipe(Effect.asVoid),
		deleteSessions: sql`delete from "session"`.pipe(Effect.asVoid),
		expireSessions: (userId?: string) =>
			Effect.gen(function* () {
				const expiredAt = DateTime.toDateUtc(DateTime.subtract(yield* DateTime.now, { seconds: 1 }));
				yield* sql`update "session" set "expiresAt" = ${expiredAt} ${userId === undefined ? sql.literal("") : sql`where "userId" = ${userId}`}`;
			}),
		migrate: migrateBetterAuth,
		omitImageColumn: sql`alter table "user" drop column image`.pipe(Effect.asVoid),
		omitRole: (userId: string) =>
			Effect.gen(function* () {
				yield* sql`alter table "user" alter column role drop not null`;
				yield* sql`update "user" set role = null where id = ${userId}`;
			}),
		omitRoleColumn: sql`alter table "user" drop column role`.pipe(Effect.asVoid),
		roleColumn: decodedRows(
			RoleColumn,
			sql`
			select data_type as type, is_nullable as nullable, column_default as "default"
			from information_schema.columns where table_schema = current_schema() and table_name = 'user' and column_name = 'role'`,
		),
		sessions: decodedRows(
			SessionOwner,
			sql`select s.id, s."userId", s."ipAddress", u.email from "session" s join "user" u on u.id = s."userId" order by u.email, s.id`,
		),
		sessionsFor: Effect.fnUntraced(function* (userId: string) {
			const sessions = yield* readSessions(userId);
			const now = yield* DateTime.now;
			return sessions.map((session) => ({ ...session, expired: DateTime.toEpochMillis(session.expiresAt) <= DateTime.toEpochMillis(now) }));
		}),
		storeVerification: (identifier: string, value: string) =>
			sql`insert into verification (id, identifier, value, "expiresAt", "createdAt", "updatedAt")
				values (${identifier}, ${identifier}, ${value}, 'infinity', now(), now())`.pipe(Effect.asVoid),
		// Writes the rows straight away, because a story needs more of them than sign-ins would bring in time.
		strangersWithSessions: (count: number) =>
			Effect.gen(function* () {
				yield* sql`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
					select 'stranger-' || n, 'stranger', 'stranger-' || n || '@example.test', true, now(), now() from generate_series(1, ${count}::int) n`;
				yield* sql`insert into "session" (id, token, "userId", "expiresAt", "createdAt", "updatedAt")
					select id, id, id, 'infinity', now(), now() from "user" where name = 'stranger'`;
			}),
		unlinkAccounts: (userId: string) => sql`delete from "account" where "userId" = ${userId}`.pipe(Effect.asVoid),
		userRoles: decodedRows(UserRole, sql`select email, role from "user" order by email`),
		users: decodedRows(UserAccount, sql`select id, email, name from "user" order by email`),
		verifications: decodedRows(Schema.Struct({ identifier: Schema.String }), sql`select identifier from verification`),
	};
});
