import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NATIVE_ORIGIN } from "#test/native-sessions/host.ts";
import { forwardedNative, origins, proxyTrust, siblingOrigins } from "#test/native-sessions/originStory.ts";
import { transport, trustedProxy } from "#test/rpc/transportStory.ts";

const FORBIDDEN = "forbidden: Local same-origin requests only";
const SIBLING = "https://frontend.example.com";
const phone = { bearer: true, origin: NATIVE_ORIGIN };
const page = { cookie: true, origin: "https://app.example" };
const sibling = { cookie: true, origin: SIBLING };

origins.it(
	"behind a proxy the host trusts, our phone app, the app's own page and a listed frontend all get in",
	[siblingOrigins([SIBLING]), proxyTrust("127.0.0.1"), forwardedNative()],
	function* ({ authSession, preflight, profile, signIn, socketProfile }) {
		yield* outcomes([
			["the phone app's preflight", () => preflight("/rpc", NATIVE_ORIGIN), { allowOrigin: NATIVE_ORIGIN, status: 204 }],
			["the phone app's sign-in", () => signIn(NATIVE_ORIGIN), { answer: "signed in", credential: "issued" }],
			["the phone app's session", () => authSession(phone), "the native user"],
			["the phone app's profile", () => profile(phone), "answered with the profile"],
			["the phone app's socket", () => socketProfile(phone), "answered with the profile"],
			["the page's session", () => authSession(page), "the native user"],
			["the page's profile", () => profile(page), "answered with the profile"],
			["the page's socket", () => socketProfile(page), "answered with the profile"],
			["the frontend's session", () => authSession(sibling), "the native user"],
			["the frontend's profile", () => profile(sibling), "answered with the profile"],
		]);
	},
);

origins.it(
	"behind a proxy the host does not trust, the same callers are refused at every door before any session lookup",
	[siblingOrigins([SIBLING]), proxyTrust("127.0.0.2"), forwardedNative()],
	function* ({ authSession, preflight, profile, sessionLookups, signIn, socketUpgrade }) {
		yield* outcomes([
			["the phone app's preflight", () => preflight("/rpc", NATIVE_ORIGIN), { allowOrigin: "none", status: 403 }],
			["the phone app's sign-in", () => signIn(NATIVE_ORIGIN), { answer: `${FORBIDDEN} (problem)`, credential: "none" }],
			["the phone app's session", () => authSession(phone), `${FORBIDDEN} (problem)`],
			["the phone app's profile", () => profile(phone), FORBIDDEN],
			["the phone app's socket", () => socketUpgrade(NATIVE_ORIGIN), "refused with HTTP 403"],
			["the page's session", () => authSession(page), `${FORBIDDEN} (problem)`],
			["the page's profile", () => profile(page), FORBIDDEN],
			["the page's socket", () => socketUpgrade(page.origin), "refused with HTTP 403"],
			["the frontend's session", () => authSession(sibling), `${FORBIDDEN} (problem)`],
			["the frontend's profile", () => profile(sibling), FORBIDDEN],
			["session lookups", () => sessionLookups(), 0],
		]);
	},
);

const listed = trustedProxy(" 10.0.0.0/24, 2001:db8::/32 ");

transport.it(
	"a proxy is trusted by its address or range in either IP version, and only then does the page it forwards get in",
	[listed],
	function* ({ forwardedRequestFrom }) {
		yield* outcomes([
			["IPv4", () => forwardedRequestFrom("10.0.0.2"), "served"],
			["IPv4 on a dual-stack socket", () => forwardedRequestFrom("::ffff:10.0.0.2"), "served"],
			["IPv6", () => forwardedRequestFrom("2001:db8::1"), "served"],
			["a neighbour outside the IPv4 range", () => forwardedRequestFrom("10.0.1.2"), "forbidden"],
			["a neighbour outside the IPv6 range", () => forwardedRequestFrom("2001:db9::1"), "forbidden"],
			["a peer the transport cannot name", () => forwardedRequestFrom(undefined), "forbidden"],
		]);
	},
);

transport.it("without proxy trust, not even this machine may forward", [trustedProxy(undefined)], function* ({ forwardedRequestFrom }) {
	expect(yield* forwardedRequestFrom("127.0.0.1")).toBe("forbidden");
});

transport.it("one invalid entry makes the whole proxy trust void", [trustedProxy("127.0.0.1,invalid")], function* ({ forwardedRequestFrom }) {
	expect(yield* forwardedRequestFrom("127.0.0.1")).toBe("forbidden");
});

transport.it(
	"a trusted proxy's request gets in when it names one public address and the page's origin is that address",
	[listed],
	function* ({ forwardedRequestFrom }) {
		const proxy = "10.0.0.2";
		yield* outcomes([
			[
				"plain HTTP on a port",
				() => forwardedRequestFrom(proxy, { origin: "http://app.example:8080", "x-forwarded-host": "app.example:8080", "x-forwarded-proto": "http" }),
				"served",
			],
			["no origin", () => forwardedRequestFrom(proxy, {}, ["origin"]), "served"],
			["another site's origin", () => forwardedRequestFrom(proxy, { origin: "https://elsewhere.example" }), "forbidden"],
			["our origin over plain HTTP", () => forwardedRequestFrom(proxy, { origin: "http://app.example" }), "forbidden"],
			["two hosts", () => forwardedRequestFrom(proxy, { "x-forwarded-host": "app.example, elsewhere.example" }, ["origin"]), "forbidden"],
			["a host with a path", () => forwardedRequestFrom(proxy, { "x-forwarded-host": "app.example/path" }, ["origin"]), "forbidden"],
			["a host with credentials", () => forwardedRequestFrom(proxy, { "x-forwarded-host": "user@app.example" }, ["origin"]), "forbidden"],
			["no host", () => forwardedRequestFrom(proxy, {}, ["origin", "x-forwarded-host"]), "forbidden"],
			["two protocols", () => forwardedRequestFrom(proxy, { "x-forwarded-proto": "https, http" }, ["origin"]), "forbidden"],
			["another protocol", () => forwardedRequestFrom(proxy, { "x-forwarded-proto": "ftp" }, ["origin"]), "forbidden"],
			["no protocol", () => forwardedRequestFrom(proxy, {}, ["origin", "x-forwarded-proto"]), "forbidden"],
		]);
	},
);

transport.it("an RPC body gets in only as NDJSON, under its legacy or its current name", [listed], function* ({ forwardedRequestFrom }) {
	yield* outcomes([
		["the legacy name", () => forwardedRequestFrom("10.0.0.2", { "content-type": "application/ndjson" }), "served"],
		["the current name", () => forwardedRequestFrom("10.0.0.2", { "content-type": "application/x-ndjson; charset=utf-8" }), "served"],
		["JSON", () => forwardedRequestFrom("10.0.0.2", { "content-type": "application/json" }), "forbidden"],
		["plain text, as a form on any page can send it", () => forwardedRequestFrom("10.0.0.2", { "content-type": "text/plain" }), "forbidden"],
	]);
});
