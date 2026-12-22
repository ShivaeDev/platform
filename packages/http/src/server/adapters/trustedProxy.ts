import { BlockList, isIP } from "node:net";
import { Schema } from "effect";

function addProxy(addresses: BlockList, entry: string): boolean {
	const [address = "", prefix, ...rest] = entry.trim().split("/");
	const type = isIP(address) === 4 ? "ipv4" : "ipv6";
	if (!ipAddress(address) || rest.length > 0) {
		return false;
	}
	if (prefix === undefined) {
		addresses.addAddress(address, type);
		return true;
	}
	if (!/^\d+$/u.test(prefix) || Number(prefix) > (type === "ipv4" ? 32 : 128)) {
		return false;
	}
	addresses.addSubnet(address, Number(prefix), type);
	return true;
}
export function proxyAddresses(value: string): BlockList | undefined {
	const addresses = new BlockList();
	return value.split(",").every((entry) => addProxy(addresses, entry)) ? addresses : undefined;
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
