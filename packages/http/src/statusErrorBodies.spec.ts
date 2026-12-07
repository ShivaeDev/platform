import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { remoteExplains } from "#test/http-client/answers.ts";
import { httpClient } from "#test/http-client/story.ts";

const BadRequest = HttpStatus.fromLiteral("BadRequest");
const longReason = "r".repeat(3000);

httpClient.it(
	"a status failure checked with an error schema carries the explanation decoded through it",
	[remoteExplains(BadRequest, '{"error":"invalid_grant"}')],
	function* ({ errorBodyOfAnswer }) {
		expect(yield* errorBodyOfAnswer()).toStrictEqual({ error: "invalid_grant" });
	},
);

httpClient.it(
	"an explanation longer than the default 2048-byte excerpt is cut and does not decode",
	[remoteExplains(BadRequest, JSON.stringify({ error: longReason }), "a 3000-character error")],
	function* ({ errorBodyOfAnswer }) {
		expect(yield* errorBodyOfAnswer()).toBe("no error body");
	},
);

httpClient.it(
	"a larger excerpt keeps that explanation whole, so it decodes",
	[remoteExplains(BadRequest, JSON.stringify({ error: longReason }), "a 3000-character error")],
	function* ({ errorBodyOfAnswer }) {
		expect(yield* errorBodyOfAnswer(4096)).toStrictEqual({ error: longReason });
	},
);
