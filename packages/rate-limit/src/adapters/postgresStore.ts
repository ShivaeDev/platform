import { Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import { Store, StoreError, tooManyRequests, type WindowRequest } from "#Store.ts";

export const postgresStore = Layer.effect(Store)(
	Effect.gen(function* () {
		const sql = (yield* SqlClient.SqlClient).withoutTransforms();
		// Fixed within a statement, so the count and the expiry of a window restart together or not at all.
		const now = sql.literal("(extract(epoch from statement_timestamp())::double precision * 1000)");
		return {
			consume: Effect.fn("RateLimit.consume")(function* ({ key, per, windowMillis }: WindowRequest) {
				const [window] = yield* sql<{ expiresAt: number; refused: boolean }>`insert into rate_limit_windows as open (key, count, expires_at)
				values (${key}, 1, ${now} + ${windowMillis})
				on conflict (key) do update set
					count = case when open.expires_at <= ${now} then 1 else open.count + 1 end,
					expires_at = case when open.expires_at <= ${now} then excluded.expires_at else open.expires_at end
				returning count > ${per} as refused, expires_at as "expiresAt"`.pipe(Effect.mapError((cause) => new StoreError({ cause })));
				if (window?.refused === true) {
					return yield* tooManyRequests(key, window.expiresAt);
				}
			}),
			forget: Effect.fn("RateLimit.forget")((key: string) =>
				sql`delete from rate_limit_windows where key = ${key}`.pipe(
					Effect.asVoid,
					Effect.mapError((cause) => new StoreError({ cause })),
				),
			),
		};
	}),
);
