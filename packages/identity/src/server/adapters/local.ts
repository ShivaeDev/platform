import { Effect, Option } from "effect";
import { HttpServerRequest, HttpServerResponse, HttpTraceContext } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { RpcSerialization } from "effect/rpc";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { proxyAddresses, proxyMatches } from "@shivaedev/http/server/adapters/trustedProxy.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

type TransportRequest = Pick<HttpServerRequest.HttpServerRequest, "headers" | "remoteAddress">;

function loopbackAddress(address: string): boolean {
	const unmapped = unmapAddress(address);
	return unmapped === "::1" || (/^127(?:\.\d{1,3}){3}$/u.test(unmapped) && unmapped.split(".").every((part) => Number(part) <= 255));
}
function unmapAddress(address: string): string {
	return address.replace(/^::ffff:/iu, "");
}
function loopbackHost(host: string | undefined): boolean {
	if (host === undefined) {
		return false;
	}
	const authority = /^(?<hostname>\[[^\]]+\]|[^:]+)(?::(?<port>\d{1,5}))?$/u.exec(host)?.groups;
	if (authority === undefined || (authority.port !== undefined && Number(authority.port) > 65_535)) {
		return false;
	}
	const hostname = authority.hostname?.toLowerCase();
	return hostname !== undefined && (hostname === "localhost" || hostname === "[::1]" || loopbackAddress(hostname));
}
export function sameOrigin(request: Pick<TransportRequest, "headers">): boolean {
	const origin = request.headers.origin;
	if (origin === undefined) {
		return true;
	}
	try {
		const url = new URL(origin);
		return url.protocol === "http:" && url.origin === origin && url.host === request.headers.host;
	} catch {
		return false;
	}
}
export const loopbackOnly = Effect.fnUntraced(function* <E, R>(handler: Effect.Effect<HttpServerResponse.HttpServerResponse, E, R>) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	return loopbackHost(request.headers.host) && Option.match(request.remoteAddress, { onNone: () => true, onSome: loopbackAddress })
		? yield* handler
		: HttpServerResponse.text("Only loopback hosts are served", { status: HttpStatus.fromLiteral("Forbidden") });
});
export function trustedProxyPeer(trustedProxy?: string): (address: string) => boolean {
	const addresses = trustedProxy === undefined ? undefined : proxyAddresses(trustedProxy);
	return (address) => addresses !== undefined && proxyMatches(addresses, address);
}

function proxyOrigin({ headers, remoteAddress }: TransportRequest, isTrustedProxy: (address: string) => boolean, native: boolean): boolean {
	const { origin, "x-forwarded-host": host, "x-forwarded-proto": protocol } = headers;
	return Option.exists(remoteAddress, isTrustedProxy) && (native || origin === undefined || origin === `${protocol}://${host}`);
}
export function localTransport(trustedProxy?: string, nativeOrigins: readonly string[] = []) {
	const isTrustedProxy = trustedProxyPeer(trustedProxy);
	return (request: TransportRequest): boolean => {
		const native = nativeOrigins.includes(request.headers.origin ?? "");
		const local = loopbackHost(request.headers.host) && Option.exists(request.remoteAddress, loopbackAddress);
		return (local && (native || sameOrigin(request))) || proxyOrigin(request, isTrustedProxy, native);
	};
}

function refusedBecause({ headers, remoteAddress }: TransportRequest, trustedProxy: string | undefined): string {
	if (Option.exists(remoteAddress, trustedProxyPeer(trustedProxy))) {
		return `the proxy forwards it for ${headers["x-forwarded-proto"]}://${headers["x-forwarded-host"]}`;
	}
	if (!Option.exists(remoteAddress, loopbackAddress)) {
		return "TRUSTED_PROXY does not name its sender";
	}
	return loopbackHost(headers.host)
		? `the app is at http://${headers.host}`
		: `this machine is not called ${headers.host}, and TRUSTED_PROXY names no proxy on it`;
}

const refusal = Effect.fnUntraced(function* (reason: string) {
	const { headers } = yield* HttpServerRequest.HttpServerRequest;
	yield* Effect.logWarning(`Refused a request ${headers.origin === undefined ? "without an origin" : `from ${headers.origin}`}: ${reason}`);
	return ProblemDetails.toResponse(problemDetails(new Forbidden({ message: "Local same-origin requests only" })));
});

export const refusedTransport = Effect.fnUntraced(function* (trustedProxy?: string, nativeOrigins: readonly string[] = []) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	return localTransport(trustedProxy, nativeOrigins)(request)
		? Option.none<HttpServerResponse.HttpServerResponse>()
		: Option.some(yield* refusal(refusedBecause(request, trustedProxy)));
});

export const localRpcGuard = Effect.fnUntraced(function* <E, R>(
	effect: Effect.Effect<HttpServerResponse.HttpServerResponse, E, R>,
	trustedProxy?: string,
) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const policy = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy));
	const refused = yield* refusedTransport(trustedProxy, [...(policy?.nativeOrigins ?? []), ...(policy?.origin.trustedOrigins ?? [])]);
	if (Option.isSome(refused)) {
		return refused.value;
	}
	const serialization = yield* RpcSerialization.RpcSerialization;
	const contentType = request.headers["content-type"]?.split(";")[0]?.trim().toLowerCase();
	const legacyNdjson = serialization.contentType === RpcSerialization.ndjson.contentType && contentType === "application/ndjson";
	return contentType === serialization.contentType || legacyNdjson
		? yield* continueHttpTrace(effect)
		: yield* refusal(`its content type is ${contentType}`);
});

// Only OAuth clients use Basic, for credentials of their own; every other scheme may hold somebody's session.
function carriesSession({ headers }: TransportRequest): boolean {
	return headers.cookie !== undefined || !/^(?:basic\s.*)?$/iu.test(headers.authorization ?? "");
}

// A request that names one of the origins or carries a session is held to the transports the host admits at /rpc, whose proxy trust is read
// per request. Any other comes from outside the app, such as an OAuth client, and meets only the provider's own checks.
export const localAuthGuard = Effect.fnUntraced(function* <E, R>(
	effect: Effect.Effect<HttpServerResponse.HttpServerResponse, E, R>,
	origins: readonly string[],
) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const { trustedProxy } = yield* HostClientAddress;
	const guarded = origins.includes(request.headers.origin ?? "") || carriesSession(request);
	const refused = guarded ? yield* refusedTransport(trustedProxy, origins) : Option.none();
	return Option.isSome(refused) ? refused.value : yield* effect;
});

const continueHttpTrace = Effect.fnUntraced(function* <A, E, R>(effect: Effect.Effect<A, E, R>) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const incoming = HttpTraceContext.w3c(request.headers);
	if (Option.isNone(incoming)) {
		return yield* effect;
	}
	const parent = Option.getOrElse(yield* Effect.option(Effect.currentParentSpan), () => incoming.value);
	return yield* Effect.withParentSpan(effect, parent);
});
