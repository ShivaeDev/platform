import { Clock, Duration, Effect, Option, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { TooManyRequests } from "@shivaedev/errors/taxonomy.ts";

export interface RateLimitOptions {
	readonly key: string;
	readonly per: number;
	readonly window: Duration.Input;
}

const Attempt = Schema.Struct({ expiresAt: Schema.Number, first: Schema.Boolean, refused: Schema.Boolean });

// Joins the caller's transaction, so it is only for a count that may go when what it counted goes, such as a mail that is queued there.
export const countAttempt = Effect.fn("RateLimit.countAttempt")(function* ({ key, per, window }: RateLimitOptions) {
	const windowMillis = Duration.toMillis(window);
	if (!Number.isSafeInteger(per) || per < 1 || !Number.isFinite(windowMillis) || windowMillis <= 0) {
		return yield* Effect.die(new RangeError("Rate limits require a positive integer per and a finite positive window"));
	}
	const sql = yield* SqlClient.SqlClient;
	const now = yield* Clock.currentTimeMillis;
	const attempt = yield* SqlSchema.findOne({
		execute: () => sql`insert into rate_limit_windows as open (key, count, expires_at)
			values (${key}, 1, ${now + windowMillis})
			on conflict (key) do update set
				count = case when open.expires_at <= ${now} then 1 else open.count + 1 end,
				expires_at = case when open.expires_at <= ${now} then excluded.expires_at else open.expires_at end
			returning count = 1 as first, count > ${per} as refused, expires_at as "expiresAt"`,
		Request: Schema.Void,
		Result: Attempt,
	})().pipe(Effect.catchTags({ NoSuchElementError: Effect.die, SchemaError: Effect.die }));
	if (attempt.first) {
		// Keys hold visitors' addresses, so each new window clears the expired ones. Two counts that did it in their own statement could block each other.
		yield* sql`delete from rate_limit_windows where key in (
			select key from rate_limit_windows where expires_at <= ${now} for update skip locked
		)`;
	}
	if (attempt.refused) {
		return yield* new TooManyRequests({ key, message: "Too many attempts. Wait a moment and try again.", retryAt: attempt.expiresAt });
	}
});

export const rateLimit = Effect.fn("RateLimit.rateLimit")(function* (options: RateLimitOptions) {
	const sql = yield* SqlClient.SqlClient;
	// A rollback would take the count with it, so a failed attempt would be free. A second connection from inside could wait for ever on a full pool.
	if (Option.isSome(yield* Effect.serviceOption(sql.transactionService))) {
		return yield* Effect.die(new Error(`Call rateLimit before the transaction starts, or a rollback forgets the attempt on ${options.key}`));
	}
	yield* countAttempt(options);
});

export const forgetAttempts = Effect.fn("RateLimit.forgetAttempts")(function* (key: string) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`delete from rate_limit_windows where key = ${key}`;
});
