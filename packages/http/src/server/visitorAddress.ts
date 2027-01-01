import { Effect, Option, Result } from "effect";
import { HttpServerRequest } from "effect/http";
import * as IpNetwork from "effect/net/IpNetwork";
import * as NetAddress from "effect/net/NetAddress";
import { clientAddress } from "#server/clientAddress.ts";
import { HostClientAddress } from "#server/HostClientAddress.ts";

const UNKNOWN = "unknown";

// One household with IPv6 may use any address of its network, so the network names it.
function household(address: string) {
	return Result.match(
		Result.map(NetAddress.ipFromString(address), (ip) => NetAddress.toCanonical(ip)),
		{
			onFailure: () => UNKNOWN,
			onSuccess: (ip) => (NetAddress.isIpv6Address(ip) ? IpNetwork.format(IpNetwork.fromAddressUnsafe(ip, 64)) : NetAddress.formatIp(ip)),
		},
	);
}

// Where a call comes from, in an operation as in a route. What no browser called, such as a job, has no address.
export const visitorAddress = Effect.gen(function* () {
	const request = Option.getOrUndefined(yield* Effect.serviceOption(HttpServerRequest.HttpServerRequest));
	if (request === undefined) {
		return UNKNOWN;
	}
	const { address } = yield* clientAddress(yield* HostClientAddress)(new Headers(request.headers)).pipe(
		Effect.provideService(HttpServerRequest.HttpServerRequest, request),
	);
	return address === undefined ? UNKNOWN : household(address);
}).pipe(Effect.withSpan("Http.visitorAddress"));
