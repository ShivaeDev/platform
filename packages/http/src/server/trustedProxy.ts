import { Result, Schema } from "effect";
import * as IpInterface from "effect/net/IpInterface";
import * as IpNetwork from "effect/net/IpNetwork";
import * as NetAddress from "effect/net/NetAddress";

function proxyNetworks(value: string) {
	return Result.all(value.split(",").map((entry) => Result.map(IpInterface.fromString(entry.trim()), IpNetwork.fromInterface)));
}

export const TrustedProxy = Schema.String.check(
	Schema.makeFilter((value) => Result.isSuccess(proxyNetworks(value)), {
		message: "Expected a comma-separated list of IPv4 or IPv6 addresses or CIDR ranges",
	}),
);

export function trustedProxyPeer(trustedProxy: string | undefined): (address: string) => boolean {
	const networks = trustedProxy === undefined ? [] : Result.getOrElse(proxyNetworks(trustedProxy), () => []);
	return (address) =>
		Result.match(NetAddress.ipFromString(address), {
			onFailure: () => false,
			// A dual-stack socket writes an IPv4 peer as ::ffff:10.0.0.1, and a proxy may be named either way.
			onSuccess: (peer) => networks.some((network) => IpNetwork.contains(network, peer) || IpNetwork.contains(network, NetAddress.toCanonical(peer))),
		});
}
