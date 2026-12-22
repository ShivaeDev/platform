import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { allowedList, bodyLimit, githubEntries } from "#test/app/signInTraits.ts";
import { app, passwordMember } from "#test/app/story.ts";

app.it(
	"while the provider fails a visitor is told that auth is unavailable, and the log keeps the reason without the token, the password or the cookie",
	[allowedList(githubEntries("alice")), passwordMember("alice")],
	function* ({ agentActsFor, diagnosticMentions, hostStops, logged, loggedFailures, passwordSignIn, providerFails }) {
		const failure = { cause: "password=<redacted>", cookie: "<redacted>", message: "The provider is down: token=<redacted>" };
		yield* providerFails();
		yield* outcomes([
			["alice's sign-in", () => passwordSignIn("alice"), "HTTP 503"],
			["an agent of alice's, outside the host", () => agentActsFor("alice"), "failed with auth unavailable"],
		]);
		yield* hostStops();

		yield* outcomes([
			["the request", () => logged("Authentication provider failed"), [{ requestId: "alice-signs-in", traced: true }, { requestId: undefined }]],
			["the failures", () => loggedFailures(), [failure, failure]],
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
