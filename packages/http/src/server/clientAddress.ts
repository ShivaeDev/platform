import { Config, Effect, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import { ipAddress, proxyAddresses, proxyMatches } from "#server/adapters/trustedProxy.ts";

export interface ClientAddress {
	readonly address: string | undefined;
	readonly source: "peer" | "forwarded";
}

export interface ClientAddressOptions {
	readonly clientIpHeader?: string | undefined;
	readonly trustedProxy?: string | undefined;
}

// The name keeps its AUTH_ prefix because Better Auth and the application host read this one setting, so both resolve the same client.
export const clientIpHeaderConfig = Config.String("AUTH_CLIENT_IP_HEADER").pipe(Config.withDefault("x-forwarded-for"));

const FORWARDING_HEADERS = ["forwarded", "x-forwarded-for", "x-real-ip"];

export function clientAddress(options: ClientAddressOptions) {
	const header = options.clientIpHeader ?? "x-forwarded-for";
	const proxies = options.trustedProxy === undefined ? undefined : proxyAddresses(options.trustedProxy);
	function trusted(address: string) {
		return proxies !== undefined && proxyMatches(proxies, address);
	}
	function forwardedClient(value: string | null) {
		const hops = (value ?? "")
			.split(",")
			.map((hop) => hop.trim())
			.filter((hop) => hop !== "");
		const client = hops.findLast((hop) => !(ipAddress(hop) && trusted(hop)));
		return client !== undefined && ipAddress(client) ? client : undefined;
	}
	return Effect.fnUntraced(function* (headers: Headers) {
		const request = yield* HttpServerRequest.HttpServerRequest;
		const peer = Option.getOrUndefined(request.remoteAddress);
		if (peer === undefined || !trusted(peer)) {
			for (const name of [...FORWARDING_HEADERS, header]) {
				headers.delete(name);
			}
			return { address: peer, source: "peer" } satisfies ClientAddress;
		}
		const forwarded = forwardedClient(headers.get(header));
		return (forwarded === undefined ? { address: peer, source: "peer" } : { address: forwarded, source: "forwarded" }) satisfies ClientAddress;
	});
}
