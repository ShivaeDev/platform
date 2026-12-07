import { expect } from "vitest";
import { clockReadsTenSeconds, remoteAnswers } from "#test/http-client/answers.ts";
import { httpClient } from "#test/http-client/story.ts";

for (const [retryAfter, until] of [
	["120", "1970-01-01 00:02:10 UTC"],
	["0", "1970-01-01 00:00:10 UTC"],
	["Thu, 01 Jan 1970 01:00:00 GMT", "1970-01-01 01:00:00 UTC"],
	["Thursday, 01-Jan-70 01:00:00 GMT", "1970-01-01 01:00:00 UTC"],
	["Thu Jan  1 01:00:00 1970", "1970-01-01 01:00:00 UTC"],
	["Thu, 01 Jan 1970 00:00:05 GMT", "1970-01-01 00:00:05 UTC"],
] as const) {
	httpClient.it(
		`an HTTP 429 with Retry-After: ${retryAfter} is rate limited until ${until}`,
		[clockReadsTenSeconds, remoteAnswers(429, { "Retry-After": retryAfter })],
		function* ({ answerOutcome }) {
			expect(yield* answerOutcome()).toBe(`rate limited until ${until}`);
		},
	);
}

for (const retryAfter of ["garbage", "-1", "1.5", "Infinity", "Thu, 99 Jan 1970 01:00:00 GMT", "9".repeat(400)]) {
	httpClient.it(
		`an HTTP 429 with the invalid Retry-After: ${retryAfter.slice(0, 40)} is rate limited without an instant`,
		[clockReadsTenSeconds, remoteAnswers(429, { "Retry-After": retryAfter })],
		function* ({ answerOutcome }) {
			expect(yield* answerOutcome()).toBe("rate limited");
		},
	);
}

httpClient.it("an HTTP 429 without Retry-After is rate limited without an instant", [remoteAnswers(429)], function* ({ answerOutcome }) {
	expect(yield* answerOutcome()).toBe("rate limited");
});
