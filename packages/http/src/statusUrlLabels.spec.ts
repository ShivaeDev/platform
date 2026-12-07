import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { remoteExplains } from "#test/http-client/answers.ts";
import { httpClient } from "#test/http-client/story.ts";

httpClient.it(
	"a status failure checked with a url label carries the label in place of the request's path",
	[remoteExplains(HttpStatus.fromLiteral("BadRequest"), '{"error":"invalid_grant"}')],
	function* ({ labelledFailureOfAnswer }) {
		expect(yield* labelledFailureOfAnswer("/hooks/:token")).toStrictEqual({
			message: expect.stringMatching(/^HTTP 400: POST [^ ]+\/hooks\/:token: /u),
			path: "/hooks/:token",
		});
	},
);
