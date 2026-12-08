import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { fetchRoutes } from "#test/app-host/fetchRoutes.ts";
import { configuration, environment, host } from "#test/app-host/story.ts";

const FORGED = { forwarded: "for=198.51.100.99", "x-forwarded-for": "198.51.100.99", "x-real-ip": "203.0.113.10" };

host.it("a Fetch API route hands its handler the posted body and the peer address", [fetchRoutes], function* ({ postToFetchRoute }) {
	expect(yield* postToFetchRoute("hello")).toStrictEqual({
		body: "hello",
		client: { address: "127.0.0.1", source: "peer" },
		forwarded: {},
		method: "POST",
	});
});

host.it(
	"an untrusted peer's forwarding headers are gone from the handler's Request and leave the peer address",
	[fetchRoutes],
	function* ({ postToFetchRoute }) {
		expect(yield* postToFetchRoute("forged", FORGED)).toStrictEqual({
			body: "forged",
			client: { address: "127.0.0.1", source: "peer" },
			forwarded: {},
			method: "POST",
		});
	},
);

host.it(
	"a trusted proxy's rightmost untrusted forwarded address becomes the client address",
	[fetchRoutes, environment({ "TRUSTED_PROXY": "127.0.0.1" })],
	function* ({ postToFetchRoute }) {
		expect(yield* postToFetchRoute("forwarded", { "x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1" })).toMatchObject({
			client: { address: "203.0.113.20", source: "forwarded" },
			forwarded: { "x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1" },
		});
	},
);

const customHeader = environment({ "AUTH_CLIENT_IP_HEADER": "cf-connecting-ip" });

host.it(
	"a trusted proxy's address in the auth client-IP header becomes the client address",
	[fetchRoutes, environment({ "TRUSTED_PROXY": "127.0.0.1" }), customHeader],
	function* ({ postToFetchRoute }) {
		expect(yield* postToFetchRoute("custom", { "cf-connecting-ip": "203.0.113.30", "x-forwarded-for": "198.51.100.99" })).toMatchObject({
			client: { address: "203.0.113.30", source: "forwarded" },
		});
	},
);

host.it(
	"an untrusted peer's auth client-IP header is gone from the handler's Request",
	[fetchRoutes, customHeader],
	function* ({ postToFetchRoute }) {
		expect(yield* postToFetchRoute("forged", { ...FORGED, "cf-connecting-ip": "203.0.113.30" })).toStrictEqual({
			body: "forged",
			client: { address: "127.0.0.1", source: "peer" },
			forwarded: {},
			method: "POST",
		});
	},
);

host.it(
	"a body over the host's limit is refused with 413 before the Fetch API handler runs",
	[fetchRoutes, configuration({ maxBodySize: 8 })],
	function* ({ handledCalls, postToFetchRoute }) {
		yield* outcomes([
			["response", () => postToFetchRoute("more than eight bytes"), "status 413"],
			["handled calls", handledCalls, []],
		]);
	},
);

host.it("a client that disconnects aborts the Fetch API handler's upstream request", [fetchRoutes], function* ({ abortWhileUpstreamWaits }) {
	expect(yield* abortWhileUpstreamWaits()).toBe("upstream request aborted");
});
