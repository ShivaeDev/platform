import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ANDROID_ORIGIN, NATIVE_ORIGIN } from "#test/native-sessions/host.ts";
import { origins, siblingOrigins, withoutNativeOrigins } from "#test/native-sessions/originStory.ts";
import { REQUESTED_HEADERS } from "#test/native-sessions/originVerbs.ts";

const FORBIDDEN = "forbidden: Local same-origin requests only";

origins.it(
	"our phone app gets in at every door from iOS and Android, and no answer lets a browser add its cookies",
	[],
	function* ({ authSession, lastCors, preflight, profile, signIn, socketUpgrade }) {
		for (const origin of [NATIVE_ORIGIN, ANDROID_ORIGIN]) {
			const cors = { allowOrigin: origin, credentials: "not allowed", exposed: "set-auth-token", vary: "Origin" };
			const granted = { ...cors, allowHeaders: REQUESTED_HEADERS, status: 204 };
			yield* outcomes([
				["sign-in preflight", () => preflight("/api/auth/sign-in/email", origin), granted],
				["sign-in", () => signIn(origin), { answer: "signed in", credential: "issued" }],
				["session", () => authSession({ bearer: true, origin }), "the native user"],
				["session CORS", () => lastCors(), cors],
				["RPC preflight", () => preflight("/rpc", origin), granted],
				["profile over RPC", () => profile({ bearer: true, origin }), "answered with the profile"],
				["RPC CORS", () => lastCors(), cors],
				["socket", () => socketUpgrade(origin), "opened"],
			]);
		}
	},
);

origins.it(
	"only its bearer header signs our phone app in, never a cookie or an RPC message, even when the app also lists its origin for browsers",
	[siblingOrigins([NATIVE_ORIGIN])],
	function* ({ authSession, lastCors, profile }) {
		const origin = NATIVE_ORIGIN;
		yield* outcomes([
			["cookie on the auth route", () => authSession({ cookie: true, origin }), "no session"],
			["cookie over RPC", () => profile({ cookie: true, origin }), "failed with unauthorized"],
			["RPC CORS", () => lastCors(), { allowOrigin: origin, credentials: "not allowed" }],
			["bearer and cookie inside the message", () => profile({ messageCredentials: true, origin }), "failed with unauthorized"],
			["bearer beside a cookie on the auth route", () => authSession({ bearer: true, cookie: true, origin }), "the native user"],
			["bearer beside a cookie over RPC", () => profile({ bearer: true, cookie: true, origin }), "answered with the profile"],
		]);
	},
);

origins.it(
	"an app that declares no phone origins refuses a phone app at every door before any session lookup",
	[withoutNativeOrigins],
	function* ({ preflight, profile, sessionLookups, signIn, socketUpgrade }) {
		yield* outcomes([
			["preflight", () => preflight("/rpc", NATIVE_ORIGIN), { allowOrigin: "none", status: 403 }],
			["sign-in", () => signIn(NATIVE_ORIGIN), { answer: 'forbidden: {"message":"Invalid origin","code":"INVALID_ORIGIN"}', credential: "none" }],
			["profile over RPC", () => profile({ bearer: true, origin: NATIVE_ORIGIN }), FORBIDDEN],
			["socket", () => socketUpgrade(NATIVE_ORIGIN), "refused with HTTP 403"],
			["session lookups", () => sessionLookups(), 0],
		]);
	},
);

origins.it(
	"a native WebSocket subscription with a bearer receives its result and server reconciliation completion",
	[],
	function* ({ hostResyncs, nativeStreamOpens, nextUpdate }) {
		expect(yield* nativeStreamOpens(NATIVE_ORIGIN)).toBe("result");

		const openStreams = yield* hostResyncs();

		yield* outcomes([
			["next update", () => nextUpdate(), "unchanged"],
			["open streams", () => Effect.succeed(openStreams), "one open stream"],
		]);
	},
);
