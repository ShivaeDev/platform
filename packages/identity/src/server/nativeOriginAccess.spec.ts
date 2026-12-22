import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ANDROID_ORIGIN, NATIVE_ORIGIN } from "#test/native-sessions/host.ts";
import { forwardedNative, origins, proxyTrust } from "#test/native-sessions/originStory.ts";
import { REQUESTED_HEADERS } from "#test/native-sessions/originVerbs.ts";

origins.it(
	"behind the proxy that the host trusts, our phone app gets in at every door from iOS and Android, and no answer lets a browser add its cookies",
	[proxyTrust("127.0.0.1"), forwardedNative()],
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
	"only its bearer header signs our phone app in, never a browser's cookie that signs our own page in",
	[],
	function* ({ authSession, profile, socketProfile }) {
		const phone = { cookie: true, origin: NATIVE_ORIGIN };
		yield* outcomes([
			["our own page's cookie", () => authSession({ cookie: true, sameOrigin: true }), "the native user"],
			["that cookie on the auth route", () => authSession(phone), "no session"],
			["that cookie over RPC", () => profile(phone), "failed with unauthorized"],
			["that cookie over the socket", () => socketProfile(phone), "failed with unauthorized"],
			["the bearer beside it", () => profile({ ...phone, bearer: true }), "answered with the profile"],
		]);
	},
);
