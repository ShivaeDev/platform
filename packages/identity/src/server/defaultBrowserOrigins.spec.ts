import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { origins, publicUrl, withoutNativeOrigins } from "#test/native-sessions/originStory.ts";

const PUBLIC_URL = "https://app.example.test";

origins.it("without a declared browser policy, a cookie request without an Origin reads the profile", [], function* ({ profile }) {
	expect(yield* profile({ cookie: true })).toBe("answered with the profile");
});

origins.it(
	"with PUBLIC_URL and no declared browser policy, the public origin reads the profile with its cookie and credentialed CORS",
	[withoutNativeOrigins, publicUrl(PUBLIC_URL)],
	function* ({ lastCors, profile }) {
		const answer = yield* profile({ cookie: true, origin: PUBLIC_URL });

		yield* outcomes([
			["profile", () => Effect.succeed(answer), "answered with the profile"],
			["cors", () => lastCors(), { allowOrigin: PUBLIC_URL, credentials: "allowed" }],
		]);
	},
);

origins.it(
	"with PUBLIC_URL and no declared browser policy, the session origin policy refuses a same-origin loopback browser before lookup",
	[withoutNativeOrigins, publicUrl(PUBLIC_URL)],
	function* ({ profile, sessionLookups }) {
		const answer = yield* profile({ cookie: true, sameOrigin: true });

		yield* outcomes([
			["profile", () => Effect.succeed(answer), "failed with forbidden"],
			["lookups", () => sessionLookups(), 0],
		]);
	},
);
