import { DateTime, Effect, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import type { AuthSchemaDeclaration } from "#server/better-auth/define.ts";
import { authTable, tables } from "#server/better-auth/tables.ts";
import { heldReactivity } from "#server/heldReactivity.ts";
import { sessionKeys } from "#signedInSessions.ts";

const SweepResult = Schema.Tuple([Schema.Struct({ removed: Schema.NumberFromString })]);

export const sweepExpiredSessions = Effect.fn("Identity.sweepExpiredSessions")(function* ({ options }: AuthSchemaDeclaration) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { session } = tables(options);
	const now = DateTime.toDateUtc(yield* DateTime.now);
	// Nobody has to use a mailed code or a link, and its row stays. A connected program gets a new pair of tokens at every refresh, and Better Auth keeps the old ones. An expired one is refused like one that is gone.
	const tokens = ["oauthAccessToken", "oauthRefreshToken", "verification"]
		.map((model) => authTable(options, model))
		.filter(({ has }) => has("expiresAt"));
	return yield* Effect.gen(function* () {
		for (const { column, table } of tokens) {
			yield* sql`delete from ${sql(table)} where ${sql(column("expiresAt"))} <= ${now}`;
		}
		const rows = yield* sql`with expired as (
			delete from ${sql(session.table)} where ${sql(session.expiresAt)} <= ${now} returning 1
		) select count(*)::text as removed from expired`;
		const [result] = yield* Schema.decodeUnknownEffect(SweepResult)(rows);
		if (result.removed > 0) {
			yield* invalidateOnCommit([sessionKeys.list]);
		}
		return result.removed;
	}).pipe(transact(), Effect.provideServiceEffect(Reactivity.Reactivity, heldReactivity));
});
