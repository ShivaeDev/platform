import { BlockList } from "node:net";
import { expect, it } from "vitest";
import { proxyAddresses, proxyMatches } from "#server/adapters/trustedProxy.ts";

it("a range covers its own peers in either IP version, also as a dual-stack socket writes them, and no neighbour", () => {
	const proxies = proxyAddresses("10.0.0.0/24, 2001:db8::/32") ?? new BlockList();
	const peers = ["10.0.0.2", "::ffff:10.0.0.2", "2001:db8::1", "10.0.1.2", "2001:db9::1"];

	expect(peers.filter((peer) => proxyMatches(proxies, peer))).toStrictEqual(["10.0.0.2", "::ffff:10.0.0.2", "2001:db8::1"]);
});

it("a trusted proxy that is a name, a wildcard, empty, a slip in an address or a range wider than its IP version is not read at all", () => {
	const slips = [
		"proxy.example",
		"*",
		"",
		" ",
		"10.0.0.1,",
		"10.0.0.999",
		"10.0.0.0/",
		"10.0.0.0/33",
		"2001:db8::/129",
		"10.0.0.0/24/1",
		"10.0.0.0/255.0.0.0",
	];

	expect(slips.filter((slip) => proxyAddresses(slip) !== undefined)).toStrictEqual([]);
});
