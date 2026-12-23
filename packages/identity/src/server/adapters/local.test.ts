import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { transport } from "#test/rpc/transport.ts";

transport.it("without a proxy, only this machine may call, and only by a name of its own", [], function* ({ localRequestFrom, warnings }) {
	yield* outcomes([
		["its IPv4 loopback address", () => localRequestFrom("127.0.0.2"), "served"],
		["the same on a dual-stack socket", () => localRequestFrom("::ffff:127.0.0.1"), "served"],
		["its IPv6 loopback address", () => localRequestFrom("::1"), "served"],
		["another machine that names localhost", () => localRequestFrom("203.0.113.9"), "forbidden"],
		["a peer the transport cannot name", () => localRequestFrom(undefined), "forbidden"],
		["a site whose name was rebound to this machine", () => localRequestFrom("127.0.0.1", "rebound.example"), "forbidden"],
		[
			"what the log says of the three",
			() => warnings(),
			[
				"Refused a request without an origin: TRUSTED_PROXY does not name its sender",
				"Refused a request without an origin: TRUSTED_PROXY does not name its sender",
				"Refused a request without an origin: this machine is not called rebound.example, and TRUSTED_PROXY names no proxy on it",
			],
		],
	]);
});

transport.it("a loopback-only Fetch page is served even without a transport address", [], function* ({ loopbackPageWithoutAddress }) {
	expect(yield* loopbackPageWithoutAddress()).toBe("served");
});
