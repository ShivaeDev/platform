import { BlockList, isIP } from "node:net";
import { Schema } from "effect";
import { addProxyAddress, proxyRanges } from "#server/adapters/proxyRanges.ts";

export function proxyAddresses(value: string): BlockList | undefined {
	const addresses = new BlockList();
	return proxyRanges(value)?.every((entry) => addProxyAddress(addresses, entry)) ? addresses : undefined;
}
export const TrustedProxy = Schema.String.check(
	Schema.makeFilter((value) => proxyAddresses(value) !== undefined, {
		message: "Expected a comma-separated list of IPv4 or IPv6 addresses or CIDR ranges",
	}),
);
export function ipAddress(address: string): boolean {
	return isIP(address) !== 0 && !address.includes("%");
}
export function proxyMatches(addresses: BlockList, address: string): boolean {
	return ipAddress(address) && addresses.check(address, isIP(address) === 4 ? "ipv4" : "ipv6");
}
