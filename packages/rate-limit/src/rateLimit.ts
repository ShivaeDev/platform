import { Clock, Duration, Effect, Option, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { TooManyRequests } from "@shivaedev/errors/taxonomy.ts";

export interface RateLimitOptions {
	readonly key: string;
	readonly per: number;
	readonly window: Duration.Input;
}

const Attempt = Schema.Struct({ fullAt: Schema.Number, taken: Schema.Number });

export const countAttempt = Effect.fn("RateLimit.countAttempt")(function* ({ key, per, window }: RateLimitOptions) {
	const windowMillis = Duration.toMillis(window);
	if (!Number.isSafeInteger(per) || per < 1 || !Number.isFinite(windowMillis) || windowMillis <= 0) {
		return yield* Effect.die(new RangeError("Rate limits require a positive integer per and a finite positive window"));
	}
	const sql = yield* SqlClient.SqlClient;
	const now = yield* Clock.currentTimeMillis;
	const drip = Math.max(1, Math.round(windowMillis / per));
	const attempt = yield* SqlSchema.findOne({
		execute: () => sql`insert into rate_limit_windows as open (key, count, expires_at)
			values (${key}, 1, ${now + drip})
			on conflict (key) do update set
				count = least(ceil((greatest(open.expires_at, ${now}) - ${now}) / ${drip}) + 1, ${per + 1}),
				expires_at = case
					when ceil((greatest(open.expires_at, ${now}) - ${now}) / ${drip}) < ${per} then greatest(open.expires_at, ${now}) + ${drip}
					else open.expires_at
				end
			returning count::double precision as taken, expires_at as "fullAt"`,
		Request: Schema.Void,
		Result: Attempt,
	})().pipe(Effect.catchTags({ NoSuchElementError: Effect.die, SchemaError: Effect.die }));
	if (attempt.taken === 1) {
		// Keys hold visitors' addresses, so whoever comes to a full bucket clears the other full ones. Two counts that did it in their own statement could block each other.
		yield* sql`delete from rate_limit_windows where key in (
			select key from rate_limit_windows where expires_at <= ${now} for update skip locked
		)`;
	}
	if (attempt.taken > per) {
		return yield* new TooManyRequests({
			key,
			message: "Too many attempts. Wait a moment and try again.",
			retryAt: attempt.fullAt - (per - 1) * drip,
		});
	}
	return { left: per - attempt.taken };
});

export const rateLimit = Effect.fn("RateLimit.rateLimit")(function* (options: RateLimitOptions) {
	const sql = yield* SqlClient.SqlClient;
	// A rollback would take the count with it, so a failed attempt would be free. Only what rolls back with its count, such as a queued mail, calls countAttempt.
	if (Option.isSome(yield* Effect.serviceOption(sql.transactionService))) {
		return yield* Effect.die(new Error(`Call rateLimit before the transaction starts, or a rollback forgets the attempt on ${options.key}`));
	}
	return yield* countAttempt(options);
});

export const forgetAttempts = Effect.fn("RateLimit.forgetAttempts")(function* (key: string) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`delete from rate_limit_windows where key = ${key}`;
});
