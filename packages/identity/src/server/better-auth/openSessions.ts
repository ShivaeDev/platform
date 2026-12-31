import { DateTime, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import type { AuthSchemaDeclaration } from "#server/better-auth/define.ts";
import { tables } from "#server/better-auth/tables.ts";
import { OpenSessions } from "#server/OpenSessions.ts";
import { providerFailure } from "#server/providerFailure.ts";

export function betterAuthOpenSessions({ options }: AuthSchemaDeclaration) {
	const { session } = tables(options);
	return Layer.effect(
		OpenSessions,
		Effect.map(SqlClient.SqlClient, (client) => {
			const sql = client.withoutTransforms();
			return {
				isOpen: Effect.fn("Identity.isOpen")(function* (sessionId: string) {
					const now = DateTime.toDateUtc(yield* DateTime.now);
					const found = yield* sql`select 1 from ${sql(session.table)} where id = ${sessionId} and ${sql(session.expiresAt)} > ${now}`.pipe(
						Effect.catch(providerFailure),
					);
					return found.length > 0;
				}),
			};
		}),
	);
}
