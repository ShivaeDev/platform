import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { origins, publicUrl, withoutNativeOrigins } from "#test/native-sessions/originStory.ts";
import { originPolicy } from "#test/rpc/originPolicy.ts";

const PUBLIC_URL = "https://app.example.test";

origins.it(
	"the app's own page gets in with its cookie at every door, and its answers carry no CORS",
	[],
	function* ({ authSession, authSignOut, lastCors, profile, signIn, socketProfile }) {
		const page = { cookie: true, sameOrigin: true };
		yield* outcomes([
			["sign-in", () => signIn(), { answer: "signed in", credential: "none" }],
			["session", () => authSession(page), "the native user"],
			["profile over RPC", () => profile(page), "answered with the profile"],
			["RPC CORS", () => lastCors(), { allowOrigin: "none" }],
			["profile without an Origin", () => profile({ cookie: true }), "answered with the profile"],
			["profile over the socket", () => socketProfile(page), "answered with the profile"],
			["sign-out", () => authSignOut(page), "signed out"],
		]);
	},
);

origins.it(
	"with PUBLIC_URL, only the page at that address counts as the app's own, and a loopback page is refused before any session lookup",
	[withoutNativeOrigins, publicUrl(PUBLIC_URL)],
	function* ({ lastCors, profile, sessionLookups, signIn }) {
		yield* outcomes([
			["loopback sign-in", () => signIn(), { answer: 'forbidden: {"message":"Invalid origin","code":"INVALID_ORIGIN"}' }],
			["loopback profile", () => profile({ cookie: true, sameOrigin: true }), "failed with forbidden"],
			["session lookups", () => sessionLookups(), 0],
			["public sign-in", () => signIn(PUBLIC_URL), { answer: "signed in" }],
			["public profile", () => profile({ cookie: true, origin: PUBLIC_URL }), "answered with the profile"],
			["public CORS", () => lastCors(), { allowOrigin: PUBLIC_URL, credentials: "allowed" }],
		]);
	},
);

const forwarded = { host: "internal.test", origin: "https://app.example", "x-forwarded-host": "app.example", "x-forwarded-proto": "https" };

originPolicy.it(
	"a session policy that trusts the app's own origin admits its page on this machine and through the host's proxy, and refuses every other caller",
	[],
	function* ({ call }) {
		const proxy = "10.0.0.2";
		yield* outcomes([
			["on this machine", () => call({ host: "localhost:3000", origin: "http://localhost:3000" }, "127.0.0.1"), "accepted"],
			["through the proxy", () => call(forwarded, proxy), "accepted"],
			[
				"through the proxy on a port of its own",
				() => call({ ...forwarded, origin: "https://app.example:8443", "x-forwarded-host": "app.example:8443" }, proxy),
				"accepted",
			],
			["forwarded by another peer", () => call(forwarded, "10.0.0.3"), "Forbidden"],
			["forwarded by an unknown peer", () => call(forwarded), "Forbidden"],
			["a foreign origin", () => call({ ...forwarded, origin: "https://foreign.example" }, proxy), "Forbidden"],
			["our address over plain HTTP", () => call({ ...forwarded, origin: "http://app.example" }, proxy), "Forbidden"],
			["an opaque origin", () => call({ ...forwarded, origin: "null" }, proxy), "Forbidden"],
			["two forwarded hosts", () => call({ ...forwarded, "x-forwarded-host": "app.example, foreign.example" }, proxy), "Forbidden"],
			["no origin", () => call({ host: "localhost:3000" }, "127.0.0.1"), "Forbidden"],
			[
				"a forwarded address inside the RPC message",
				() => call({ host: "internal.test", origin: "https://app.example" }, proxy, forwarded),
				"Forbidden",
			],
		]);
	},
);
