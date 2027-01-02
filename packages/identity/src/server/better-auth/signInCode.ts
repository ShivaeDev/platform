import { DateTime, Effect, Redacted, Schema } from "effect";
import { Digest, SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { SqlClient } from "effect/sql";
import { countAttempt } from "@shivaedev/rate-limit/rateLimit.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { CODE_LIVES, type UseCode } from "#mailedCode.ts";
import type { BetterAuthHookError } from "#server/better-auth/databaseHooks.ts";
import { namesAsStored } from "#server/better-auth/namesAsStored.ts";
import type { tables } from "#server/better-auth/tables.ts";

type Names = Pick<ReturnType<typeof tables>, "verification">;
type Typed = Pick<typeof UseCode.Type, "code" | "email" | "ticket">;

export const MAILS_CODES = "identity-mailed-codes";

const TRIES = 3;
const CODES = "sign-in-code:";
const WRONG_TRY = ".";

export const codeRefusals = {
	over: { code: "CODE_OVER", message: "That code no longer works. Ask for another one." },
	tooMany: { code: "TOO_MANY_CODES", message: "We sent many codes to this address already. One of our emails has a link, and with it you get more." },
	tooManyHere: { code: "TOO_MANY_CODES", message: "You asked for many codes already. Try again in a few hours." },
	unnamed: { code: "NAME_NEEDED", message: "Say what to call you." },
	wrong: { code: "CODE_WRONG", message: "That code is wrong." },
} satisfies Record<string, BetterAuthHookError>;

// A million codes are soon tried through, so what is stored also hangs on the ticket, which only the page has.
const digest = Effect.fnUntraced(function* (...parts: readonly string[]) {
	const { digest: hash } = yield* Digest.Digest.pipe(Effect.provide(Digest.layerWebCrypto));
	return Base64Url.encode(yield* hash(Digest.sha256, new TextEncoder().encode(parts.join("\n"))));
});

// Three tries for each of thirty codes leave a stranger about one chance in ten thousand a day. Ten of them may come from one network, so
// nobody uses up all the codes of somebody else from one place. Whoever does it from three places still leaves ten to the browsers where that
// person has been signed in, and the last code brings a link that makes another browser one of these. It works for a
// day, and a new one goes out after twelve hours, so there is always one that works.
export function countCode(email: string, network: string | null | undefined, wasHere: boolean) {
	const own = countAttempt({ key: `identity:code:${email}:own`, per: 10, window: "1 day" });
	const anybody = Effect.zipWith(
		countAttempt({ key: `identity:code:${email}:${network ?? "unknown"}`, per: 10, window: "1 day" }),
		countAttempt({ key: `identity:code:${email}`, per: 30, window: "1 day" }),
		(here, everywhere) => ({ isLast: here.left === 0 || everywhere.left === 0 }),
	);
	return wasHere
		? own.pipe(
				Effect.as({ isLast: false }),
				Effect.catchTag("TooManyRequests", () => Effect.fail(codeRefusals.tooManyHere)),
			)
		: anybody.pipe(Effect.catchTag("TooManyRequests", () => Effect.fail(codeRefusals.tooMany)));
}

export function sendsLink(email: string) {
	return countAttempt({ key: `identity:code:${email}:link`, per: 1, window: "12 hours" }).pipe(
		Effect.as(true),
		Effect.catchTag("TooManyRequests", () => Effect.succeed(false)),
	);
}

export const issueCode = Effect.fn("Identity.issueCode")(function* ({ verification }: Names, email: string) {
	const random = yield* SecureRandom.SecureRandom.pipe(Effect.provide(SecureRandom.layerWebCrypto));
	const code = String(yield* random.intBetween(0, 999_999)).padStart(6, "0");
	const ticket = Base64Url.encode(yield* random.randomBytes(24));
	const now = yield* DateTime.now;
	const [created, expires] = [DateTime.toDateUtc(now), DateTime.toDateUtc(DateTime.addDuration(now, CODE_LIVES))];
	const sql = yield* SqlClient.SqlClient;
	const columns = [verification.identifier, verification.value, verification.expiresAt, verification.createdAt, verification.updatedAt];
	yield* sql`insert into ${sql(verification.table)} (id, ${sql.csv(columns.map((column) => sql`${sql(column)}`))})
		values (gen_random_uuid(), ${CODES + (yield* digest(ticket))}, ${yield* digest(ticket, email, code)}, ${expires}, ${created}, ${created})`;
	return { code: Redacted.make(code), ticket };
}, namesAsStored);

const Tried = Schema.Struct({ over: Schema.Boolean, right: Schema.Boolean });

export const tryCode = Effect.fn("Identity.tryCode")(function* ({ verification }: Names, { code, email, ticket }: Typed) {
	const sql = yield* SqlClient.SqlClient;
	const value = sql(verification.value);
	const right = sql`starts_with(${value}, ${yield* digest(ticket, email, code)})`;
	const over = sql`right(${value}, ${sql.literal(String(TRIES))}) = ${WRONG_TRY.repeat(TRIES)}`;
	const [tried] = yield* readSql(Tried)`update ${sql(verification.table)}
		set ${value} = case when ${right} then ${value} else ${value} || ${WRONG_TRY} end
		where ${sql(verification.identifier)} = ${CODES + (yield* digest(ticket))}
			and ${sql(verification.expiresAt)} > ${DateTime.toDateUtc(yield* DateTime.now)} and not ${over}
		returning ${right} as "right", ${over} as "over"`.pipe(Effect.catchTag("SchemaError", Effect.die));
	if (tried === undefined || tried.over) {
		return yield* Effect.fail(codeRefusals.over);
	}
	if (!tried.right) {
		return yield* Effect.fail(codeRefusals.wrong);
	}
}, namesAsStored);

export const takeCode = Effect.fn("Identity.takeCode")(function* ({ verification }: Names, ticket: string) {
	const sql = yield* SqlClient.SqlClient;
	const taken = yield* sql`delete from ${sql(verification.table)}
		where ${sql(verification.identifier)} = ${CODES + (yield* digest(ticket))} returning 1`;
	if (taken.length === 0) {
		return yield* Effect.fail(codeRefusals.over);
	}
}, namesAsStored);
