import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bodyLimit, fetchRoutes, hostTrusts } from "#test/fetch-route/story.ts";

const PEER = { address: "127.0.0.1", source: "peer" };
const FORGED = { forwarded: "for=198.51.100.99", "x-forwarded-for": "198.51.100.99", "x-real-ip": "203.0.113.10" };

fetchRoutes.it(
	"without a body limit a library's handler answers a GET, and a POST is refused with 413 before it runs",
	[],
	function* ({ get, handledCalls, post }) {
		yield* outcomes([
			["GET", get, { body: "", client: PEER, forwarded: {}, method: "GET" }],
			["POST", () => post("hello"), "status 413"],
			["bodies the handler saw", handledCalls, [""]],
		]);
	},
);

fetchRoutes.it(
	"a library's handler gets the posted body and the caller's own address, without the forwarding headers a caller forged",
	[bodyLimit(64)],
	function* ({ post }) {
		expect(yield* post("hello", FORGED)).toStrictEqual({ body: "hello", client: PEER, forwarded: {}, method: "POST" });
	},
);

fetchRoutes.it(
	"behind a trusted proxy a library's handler gets the address of the last hop that the proxy vouches for",
	[bodyLimit(64), hostTrusts("127.0.0.1")],
	function* ({ post }) {
		expect(yield* post("forwarded", { "x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1" })).toMatchObject({
			client: { address: "203.0.113.20", source: "forwarded" },
			forwarded: { "x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1" },
		});
	},
);

fetchRoutes.it("a caller who disconnects aborts the request that a library's handler has open", [], function* ({ abortWhileUpstreamWaits }) {
	expect(yield* abortWhileUpstreamWaits()).toBe("upstream request aborted");
});
