import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { origins, siblingOrigins, withoutNativeOrigins } from "#test/native-sessions/originStory.ts";
import { REQUESTED_HEADERS } from "#test/native-sessions/originVerbs.ts";

const SIBLING = "https://frontend.example.com";

origins.it(
	"a separate frontend the app lists gets in with its cookie, and every answer allows its credentials",
	[withoutNativeOrigins, siblingOrigins([SIBLING])],
	function* ({ authSession, authSignOut, lastCors, preflight, profile, signIn }) {
		const cors = { allowOrigin: SIBLING, credentials: "allowed", vary: "Origin" };
		const granted = { ...cors, allowHeaders: REQUESTED_HEADERS, status: 204 };
		yield* outcomes([
			["auth preflight", () => preflight("/api/auth/get-session", SIBLING), granted],
			["sign-in", () => signIn(SIBLING), { answer: "signed in", credential: "none" }],
			["session", () => authSession({ cookie: true, origin: SIBLING }), "the native user"],
			["session CORS", () => lastCors(), cors],
			["RPC preflight", () => preflight("/rpc", SIBLING), granted],
			["profile over RPC", () => profile({ cookie: true, origin: SIBLING }), "answered with the profile"],
			["RPC CORS", () => lastCors(), cors],
			["sign-out", () => authSignOut({ cookie: true, origin: SIBLING }), "signed out"],
		]);
	},
);
