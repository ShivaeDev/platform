import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bodyLimit, fetchRoutes, hostTrusts } from "#test/fetch-route/story.ts";

const PEER = { address: "127.0.0.1", source: "peer" };
const FORGED = { forwarded: "for=198.51.100.99", "x-forwarded-for": "198.51.100.99", "x-real-ip": "203.0.113.10" };

fetchRoutes.it("without a body limit, a GET reaches the handler with no body and the peer address", [], function* ({ get }) {
	expect(yield* get()).toStrictEqual({ body: "", client: PEER, forwarded: {}, method: "GET" });
});

fetchRoutes.it("without a body limit, a POST is answered 413 before the handler runs", [], function* ({ handledCalls, post }) {
	const answer = yield* post("hello");

	yield* outcomes([
		["answer", () => Effect.succeed(answer), "status 413"],
		["handled calls", handledCalls, []],
	]);
});

fetchRoutes.it("under a body limit, the handler receives the posted body and the peer address", [bodyLimit(64)], function* ({ post }) {
	expect(yield* post("hello")).toStrictEqual({ body: "hello", client: PEER, forwarded: {}, method: "POST" });
});

fetchRoutes.it(
	"with no HostClientAddress, a peer's forwarding headers are gone from the handler's Request and leave the peer address",
	[bodyLimit(64)],
	function* ({ post }) {
		expect(yield* post("forged", FORGED)).toStrictEqual({ body: "forged", client: PEER, forwarded: {}, method: "POST" });
	},
);

fetchRoutes.it(
	"with HostClientAddress trusting the peer, the rightmost untrusted forwarded hop becomes the client address",
	[bodyLimit(64), hostTrusts("127.0.0.1")],
	function* ({ post }) {
		expect(yield* post("forwarded", { "x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1" })).toMatchObject({
			client: { address: "203.0.113.20", source: "forwarded" },
			forwarded: { "x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1" },
		});
	},
);

fetchRoutes.it("a client that disconnects aborts the handler's upstream request", [], function* ({ abortWhileUpstreamWaits }) {
	expect(yield* abortWhileUpstreamWaits()).toBe("upstream request aborted");
});
