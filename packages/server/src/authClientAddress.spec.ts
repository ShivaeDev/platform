import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clientIp, railway } from "#test/better-auth/clientIp.ts";

clientIp.it(
	"behind Railway's proxy alice's session records the address the proxy names, not one she forges, and the proxy's own when it names none, with a secure cookie",
	[railway],
	function* ({ signUp, signInResponse, sessionIpAddress }) {
		yield* signUp();

		const named = yield* signInResponse({
			origin: "https://app.example",
			"x-forwarded-for": "198.51.100.99, 100.64.0.3",
			"x-real-ip": "203.0.113.10",
		});
		const unnamed = yield* signInResponse({ origin: "https://app.example", "x-forwarded-for": "198.51.100.99" });

		yield* outcomes([
			[
				"sign-in",
				() => Effect.succeed(named),
				{
					cookies: expect.arrayContaining([expect.stringMatching(/^__Secure-better-auth\.session_token=.*; Secure(?:;|$)/u)]),
					status: HttpStatus.fromLiteral("OK"),
				},
			],
			["address the proxy names", () => sessionIpAddress(named.cookies), "203.0.113.10"],
			["address when it names none", () => sessionIpAddress(unnamed.cookies), "100.64.0.2"],
		]);
	},
);
