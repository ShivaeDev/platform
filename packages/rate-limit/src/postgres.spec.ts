import { expect } from "vitest";
import { limit } from "#test/makeLimiter.ts";
import { postgres } from "#test/postgres.ts";

postgres.it("admits up to the limit and refuses the next PostgreSQL call with a retry time", [], function* ({ attempt, burst }) {
	const admitted = yield* burst(limit.per, limit);
	expect(admitted).toStrictEqual(["admitted", "admitted"]);

	const refused = yield* attempt();

	expect(refused).toMatchObject({ key: "notes:alice", refusal: "TooManyRequests", retryAt: expect.any(Number) });
});

postgres.it("two callers on independent PostgreSQL pools admit only one call together", [], function* ({ race }) {
	const results = yield* race();

	expect(results).toStrictEqual(["TooManyRequests", "admitted"]);
});

postgres.it("unavailable PostgreSQL storage fails with StoreError preserving the SQL cause", [], function* ({ attempt, storageUnavailable }) {
	yield* storageUnavailable();

	const refused = yield* attempt();

	expect(refused).toStrictEqual({ refusal: "RateLimitStoreError", sqlFailure: true });
});

postgres.it("the JSON RPC client decodes a rate-limit refusal as the shared TooManyRequests with its retry details", [], function* ({ request }) {
	yield* request();
	yield* request();

	const refused = yield* request();

	expect(refused).toStrictEqual({
		key: "notes:alice",
		message: "Too many attempts. Wait a moment and try again.",
		refusal: "shared TooManyRequests",
		retryAt: expect.any(Number),
	});
});

postgres.it("an expired PostgreSQL window admits a fresh budget", [], function* ({ attempt, burst, expireWindows }) {
	yield* burst(limit.per, limit);
	expect(yield* attempt()).toMatchObject({ refusal: "TooManyRequests" });

	yield* expireWindows();
	const admitted = yield* burst(limit.per, limit);

	expect(admitted).toStrictEqual(["admitted", "admitted"]);
	expect(yield* attempt()).toMatchObject({ refusal: "TooManyRequests" });
});

postgres.it("a PostgreSQL attempt is traced as RateLimit.consume", [], function* ({ spanNamesOfAttempt }) {
	expect(yield* spanNamesOfAttempt()).toStrictEqual(expect.arrayContaining(["RateLimit.consume"]));
});
