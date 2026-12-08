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
function addressFamily(address: string) {
	const unmapped = address.replace(/^::ffff:(?=\d+\.)/iu, "");
	const family = isIP(unmapped);
	return family === 0 || unmapped.includes("%") ? undefined : { type: family === 4 ? ("ipv4" as const) : ("ipv6" as const), unmapped };
}
export function ipAddress(address: string): boolean {
	return addressFamily(address) !== undefined;
}
export function proxyMatches(addresses: BlockList, address: string): boolean {
	const family = addressFamily(address);
	return family !== undefined && addresses.check(family.unmapped, family.type);
}
