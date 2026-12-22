import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { transport } from "#test/rpc/transportStory.ts";

transport.it("without a proxy, only this machine may call, and only by a name of its own", [], function* ({ localRequestFrom }) {
	yield* outcomes([
		["its IPv4 loopback address", () => localRequestFrom("127.0.0.2"), "served"],
		["the same on a dual-stack socket", () => localRequestFrom("::ffff:127.0.0.1"), "served"],
		["its IPv6 loopback address", () => localRequestFrom("::1"), "served"],
		["another machine that names localhost", () => localRequestFrom("203.0.113.9"), "forbidden"],
		["a peer the transport cannot name", () => localRequestFrom(undefined), "forbidden"],
		["a site whose name was rebound to this machine", () => localRequestFrom("127.0.0.1", "rebound.example"), "forbidden"],
	]);
});

transport.it("a loopback-only Fetch page is served even without a transport address", [], function* ({ loopbackPageWithoutAddress }) {
	expect(yield* loopbackPageWithoutAddress()).toBe("served");
});
