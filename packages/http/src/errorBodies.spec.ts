import { expect } from "vitest";
import { outsideReply, readApis } from "#test/http-client/readApis.ts";

readApis.it(
	"an HTTP 400 OAuth answer decodes through the error schema into the failure's error body",
	[outsideReply({ error: "invalid_grant", "error_description": "the grant was revoked" }, 400)],
	function* ({ refreshesOauthToken }) {
		expect(yield* refreshesOauthToken()).toBe('oauth: status 400 {"error":"invalid_grant"}');
	},
);

readApis.it(
	"an error body that does not match the error schema fails with its status and no error body",
	[outsideReply({ message: "try later" }, 500)],
	function* ({ refreshesOauthToken }) {
		expect(yield* refreshesOauthToken()).toBe("oauth: status 500 without an error body");
	},
);

readApis.it(
	"the error body is decoded from the redacted excerpt, so a token in it reads as redacted",
	[outsideReply({ error: "invalid_grant", "refresh_token": "private-refresh" }, 400)],
	function* ({ refreshesOauthToken }) {
		expect(yield* refreshesOauthToken()).toBe('oauth: status 400 {"error":"invalid_grant","refreshToken":"<redacted>"}');
	},
);

readApis.it("a client without an error schema keeps no error body", [outsideReply({ error: "invalid_grant" }, 400)], function* ({ refreshesToken }) {
	expect(yield* refreshesToken()).toBe("withings: status 400");
});
