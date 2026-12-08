import { Effect, Option } from "effect";
import { Headers, HttpServerRequest } from "effect/http";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { transportHeaders } from "#server/transportHeaders.ts";
export interface OriginRequest {
	readonly headers: Headers.Headers;
	readonly origin: Option.Option<string>;
	readonly remoteAddress?: Option.Option<string>;
	readonly rpc: string;
	readonly trustedProxy?: string | undefined;
}
export interface OriginPolicy {
	readonly trustedOrigins?: readonly string[];
	(request: OriginRequest): boolean;
}
export interface TrustedOriginsOptions {
	readonly allow: readonly string[];
	readonly missing: "allow" | "reject";
	readonly sameOrigin?: boolean;
}
export function originRequest(
	headers: Headers.Headers,
	rpc: string,
	remoteAddress: Option.Option<string> = Option.none(),
	trustedProxy?: string,
): OriginRequest {
	return {
		headers,
		origin: Headers.get(headers, "origin"),
		remoteAddress,
		rpc,
		trustedProxy,
	};
}

export const transportOriginRequest = Effect.fn("Identity.transportOriginRequest")(function* (headers: Headers.Headers, rpc: string) {
	const transport = yield* transportHeaders(headers);
	const request = yield* Effect.serviceOption(HttpServerRequest.HttpServerRequest);
	const { trustedProxy } = yield* HostClientAddress;
	return originRequest(
		transport,
		rpc,
		Option.flatMap(request, (value) => value.remoteAddress),
		trustedProxy,
	);
});
