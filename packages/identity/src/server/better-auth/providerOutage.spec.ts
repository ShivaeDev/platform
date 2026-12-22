import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bodyLimit } from "#test/app/signInTraits.ts";
import { app } from "#test/app/story.ts";

app.it(
	"while the provider fails a visitor is told that auth is unavailable, and the log keeps the reason without the token, the password or the cookie",
	[],
	function* ({ diagnosticMentions, hostStops, logged, loggedFailure, passwordSignIn, providerFails }) {
		yield* providerFails();
		expect(yield* passwordSignIn("alice")).toBe("HTTP 503");
		yield* hostStops();

		yield* outcomes([
			["the request", () => logged("Authentication provider failed"), [{ requestId: "alice-signs-in", traced: true }]],
			[
				"the failure",
				() => loggedFailure(),
				{ cause: "password=<redacted>", cookie: "<redacted>", message: "The provider is down: token=<redacted>" },
			],
			["the token", () => diagnosticMentions("provider-token"), []],
			["the password", () => diagnosticMentions("database-password"), []],
			["the cookie", () => diagnosticMentions("provider-cookie"), []],
		]);
	},
);

app.it("a sign-in larger than the host accepts is refused before the provider reads it", [bodyLimit(64)], function* ({ postsToAuth }) {
	yield* outcomes([
		["65 bytes", () => postsToAuth(65), 413],
		["64 bytes", () => postsToAuth(64), 400],
	]);
});
