import { Effect, Option, Result, Schema } from "effect";
import * as Base64Url from "effect/encoding/Base64Url";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { namesAsStored } from "#server/better-auth/namesAsStored.ts";
import { tableNames } from "#server/better-auth/tableNames.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

const Stored = Schema.Struct({ id: Schema.String, idToken: Schema.NullOr(Schema.String), providerId: Schema.String });
const readClaims = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Struct({ email: Schema.String })));

// The address of the provider account stands only in the token that came with its last sign-in.
function emailIn(idToken: string | null): string | null {
	const [, claims = ""] = idToken?.split(".") ?? [];
	const read = Option.flatMap(Result.getSuccess(Base64Url.decodeString(claims)), readClaims);
	return Option.match(read, { onNone: () => null, onSome: ({ email }) => email });
}

// The provider accounts that this person can sign in with. A provider that the app no longer has opens no door, so its accounts do not count.
export const signInAccounts = Effect.fn("Identity.signInAccounts")(function* (userId: string) {
	const { account } = yield* tableNames;
	const { signInProviders = [] } = yield* SessionPolicy;
	const sql = yield* SqlClient.SqlClient;
	const stored = yield* readSql(Stored)`select id, ${sql(account.idToken)} as "idToken", ${sql(account.providerId)} as "providerId"
		from ${sql(account.table)} where ${sql(account.userId)} = ${userId} order by id`;
	return stored.flatMap(({ id, idToken, providerId }) =>
		signInProviders
			.filter((provider) => provider.id === providerId)
			.map((provider) => ({ email: emailIn(idToken), id, name: provider.name, provider: provider.id })),
	);
}, namesAsStored);
