import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NATIVE_ORIGIN } from "#test/native-sessions/host.ts";
import { forwardedNative, origins, proxyTrust, siblingOrigins } from "#test/native-sessions/originStory.ts";

const FORBIDDEN = "forbidden: Local same-origin requests only";
const SIBLING = "https://frontend.example.com";

origins.it(
	"behind the proxy that the host trusts, the app's own page and a listed frontend get in with their cookies",
	[siblingOrigins([SIBLING]), proxyTrust("127.0.0.1"), forwardedNative()],
	function* ({ authSession, profile, socketProfile }) {
		const page = { cookie: true, origin: "https://app.example" };
		const frontend = { cookie: true, origin: SIBLING };
		yield* outcomes([
			["the page's session, which a browser reads without an Origin", () => authSession({ cookie: true }), "the native user"],
			["the page's profile", () => profile(page), "answered with the profile"],
			["the page's socket", () => socketProfile(page), "answered with the profile"],
			["the frontend's session", () => authSession(frontend), "the native user"],
			["the frontend's profile", () => profile(frontend), "answered with the profile"],
		]);
	},
);

origins.it(
	"whoever goes around the proxy and forges its headers is refused at every door before any session lookup, even as our phone app",
	[proxyTrust("127.0.0.2"), forwardedNative()],
	function* ({ authSession, preflight, profile, sessionLookups, signIn, socketUpgrade }) {
		const caller = { bearer: true, origin: NATIVE_ORIGIN };
		yield* outcomes([
			["preflight", () => preflight("/rpc", NATIVE_ORIGIN), { allowOrigin: "none", status: 403 }],
			["sign-in", () => signIn(NATIVE_ORIGIN), { answer: `${FORBIDDEN} (problem)`, credential: "none" }],
			["session", () => authSession(caller), `${FORBIDDEN} (problem)`],
			["profile", () => profile(caller), FORBIDDEN],
			["socket", () => socketUpgrade(NATIVE_ORIGIN), "refused with HTTP 403"],
			["session lookups", () => sessionLookups(), 0],
		]);
	},
);
