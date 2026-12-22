import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NATIVE_ORIGIN } from "#test/native-sessions/host.ts";
import { forwardedNative, origins, proxyTrust, siblingOrigins, withoutNativeOrigins } from "#test/native-sessions/originStory.ts";

const FORBIDDEN = "forbidden: Local same-origin requests only";
const NO_CORS = { allowOrigin: "none", credentials: "not allowed", exposed: "none", vary: "none" };
const REFUSED = { allowOrigin: "none", status: 403 };

for (const [place, traits] of [
	["on the host itself", []],
	["behind a proxy the host trusts", [proxyTrust("127.0.0.1"), forwardedNative()]],
] as const) {
	origins.it(
		`a stranger ${place} is refused at every door before any session lookup, however close its origin is to ours`,
		traits,
		function* ({ authSession, lastCors, preflight, profile, sessionLookups, signIn, socketUpgrade }) {
			for (const origin of ["https://attacker.example", "http://attacker.example", "capacitor://localhost.evil", "https://localhost:444", "null"]) {
				yield* outcomes([
					["sign-in preflight", () => preflight("/api/auth/sign-in/email", origin), REFUSED],
					["sign-in", () => signIn(origin), { answer: expect.stringMatching(/^forbidden: /u), credential: "none" }],
					["session with a bearer", () => authSession({ bearer: true, origin }), `${FORBIDDEN} (problem)`],
					["session CORS", () => lastCors(), NO_CORS],
					["session with a browser's cookie", () => authSession({ cookie: true, origin }), `${FORBIDDEN} (problem)`],
					["RPC preflight", () => preflight("/rpc", origin), REFUSED],
					["RPC with a bearer", () => profile({ bearer: true, origin }), FORBIDDEN],
					["RPC CORS", () => lastCors(), NO_CORS],
					["RPC with a browser's cookie", () => profile({ cookie: true, origin }), FORBIDDEN],
					["RPC that names our origin in its message", () => profile({ bearer: true, messageOrigin: NATIVE_ORIGIN, origin }), FORBIDDEN],
					["socket", () => socketUpgrade(origin), "refused with HTTP 403"],
					["session lookups", () => sessionLookups(), 0],
				]);
			}
		},
	);
}

origins.it(
	"without a phone app too, a stranger's page gets nothing from a visitor's cookie: no door opens, nobody is signed out and no answer is readable",
	[withoutNativeOrigins, siblingOrigins(["https://frontend.example.com"])],
	function* ({ authSession, authSignOut, lastCors, preflight, profile, sessionLookups, signIn, socketUpgrade }) {
		const origin = "https://other.example.com";
		const invalid = 'forbidden: {"message":"Invalid origin","code":"INVALID_ORIGIN"}';
		yield* outcomes([
			["preflight", () => preflight("/rpc", origin), REFUSED],
			["sign-in", () => signIn(origin), { answer: invalid, credential: "none" }],
			["RPC", () => profile({ cookie: true, origin }), FORBIDDEN],
			["RPC CORS", () => lastCors(), NO_CORS],
			["socket", () => socketUpgrade(origin), "refused with HTTP 403"],
			["session lookups", () => sessionLookups(), 0],
			["sign-out", () => authSignOut({ cookie: true, origin }), invalid],
			["session", () => authSession({ cookie: true, origin }), "the native user"],
			["session CORS, without which the page cannot read it", () => lastCors(), NO_CORS],
		]);
	},
);

origins.it("a login provider that posts its answer from its own page still reaches its callback", [], function* ({ providerPostsBack }) {
	expect(yield* providerPostsBack("apple", "https://appleid.apple.com")).toBe("sent on to /api/auth/callback/apple");
});
