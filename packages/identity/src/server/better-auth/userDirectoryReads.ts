import { DateTime, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { AuthUnavailable, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { tables } from "#server/better-auth/tables.ts";
import { withoutGuests } from "#server/better-auth/withoutGuests.ts";
import { DirectoryUser, type UserListInput, userKeys } from "#users.ts";

const Addressed = Schema.Struct({ email: Schema.String, id: Schema.String });
const Joined = Schema.Struct({ createdAt: Schema.DateTimeUtcFromDate, id: Schema.String });
const Named = Schema.Struct({ id: Schema.String, name: Schema.String });

function unavailable() {
	return new AuthUnavailable({ message: "Could not access app users" });
}

function withoutEmptyUsername<TUser extends { readonly username?: string | null }>({ username, ...user }: TUser) {
	return username === undefined || username === null ? user : { ...user, username };
}

export const userDirectoryReads = Effect.fnUntraced(function* <TRole extends string>({ guests, options, roles: access }: RoleTables<TRole>) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { user } = tables(options);
	const User = Schema.Struct({ ...DirectoryUser.fields, role: access.Role, username: Schema.optionalKey(Schema.NullOr(Schema.String)) });
	// The username plugin keeps a normalized username for lookups and the user's own spelling as displayUsername.
	const spelling = user.displayUsername === undefined ? sql`` : sql`${sql(user.displayUsername)}, `;
	const username = user.username === undefined ? sql`` : sql`, coalesce(${spelling}${sql(user.username)}) as username`;
	const columns = sql`id, ${sql(user.name)} as name, ${sql(user.email)} as email, ${sql(user.role)} as role, ${sql(user.createdAt)} as "createdAt"${username}`;
	const people = yield* withoutGuests(user);
	function read<TRow extends Schema.Constraint>(row: TRow) {
		return (...query: Parameters<ReturnType<typeof readSql>>) =>
			readSql(row)(...query).pipe(Effect.provideService(SqlClient.SqlClient, sql), Effect.mapError(unavailable));
	}
	return {
		accountHolders: (ids: Iterable<string>) =>
			read(Schema.Struct({ id: Schema.String }))`select id from ${sql(user.table)} where ${people} and ${sql.in("id", [...ids])}`.pipe(
				Effect.map((rows) => new Set(rows.map(({ id }) => id))),
			),
		addresses: (ids: Iterable<string>) =>
			read(Addressed)`select id, ${sql(user.email)} as email from ${sql(user.table)}
				where ${people} and ${sql(user.emailVerified)} and ${sql.in("id", [...ids])}`.pipe(
				Effect.map((rows) => new Map(rows.map(({ email, id }) => [id, email]))),
			),
		list: Effect.fn("UserDirectory.list")(function* (input: typeof UserListInput.Type) {
			const page = yield* keysetPage({
				after: input.cursor,
				cursorFor: ({ createdAt, id }: typeof User.Type) => ({ createdAt, id }),
				limit: input.limit,
				orderBy: [{ column: user.createdAt, direction: "desc", value: (cursor) => DateTime.formatIso(cursor.createdAt) }],
				read: ({ limit, orderBy, seek }) =>
					read(User)`select ${columns} from ${sql(user.table)} where ${people} and ${seek} order by ${orderBy} limit ${limit}`,
				tieBreaker: { column: "id", direction: "asc", value: (cursor) => cursor.id },
			}).pipe(Effect.mapError(unavailable));
			return { next: page.next, users: page.rows.map(withoutEmptyUsername) };
		}),
		// Whoever shows a name hears when that person changes it or deletes their account.
		names: Effect.fn("UserDirectory.names")(function* <Id extends string | null>(userIds: Iterable<Id>) {
			const ids = [...new Set(userIds)].filter((id) => id !== null);
			yield* recordRead(ids.map(userKeys.item), { inferred: true });
			const rows = yield* read(Named)`select id, ${sql(user.name)} as name from ${sql(user.table)} where ${sql.in("id", ids)}`;
			const found = new Map(rows.map(({ id, name }) => [id, name]));
			return new Map<Id, string>(
				ids.flatMap((id): (readonly [Id, string])[] => {
					const name = found.get(id);
					return name === undefined ? [] : [[id, name]];
				}),
			);
		}),
		role: Effect.fn("UserDirectory.role")(function* (id: string) {
			const [found] = yield* read(Schema.Struct({ role: access.Role }))`
				select ${sql(user.role)} as role from ${sql(user.table)} where id = ${id}`;
			return found?.role ?? (yield* new NotFound({ message: "This user no longer exists." }));
		}),
		roles: () => Effect.succeed(access.Role.literals.filter((name) => name !== guests?.role)),
		signUpsSince: Effect.fn("UserDirectory.signUpsSince")(function* (time: DateTime.Utc) {
			const rows = yield* read(Joined)`
				select id, ${sql(user.createdAt)} as "createdAt" from ${sql(user.table)} where ${people} and ${sql(user.createdAt)} >= ${DateTime.toDateUtc(time)}`;
			return new Map(rows.map(({ createdAt, id }) => [id, createdAt]));
		}),
		user: Effect.fn("UserDirectory.user")(function* (id: string) {
			const [found] = yield* read(User)`select ${columns} from ${sql(user.table)} where id = ${id}`;
			return found === undefined ? yield* new NotFound({ message: "This user no longer exists." }) : withoutEmptyUsername(found);
		}),
	};
});
