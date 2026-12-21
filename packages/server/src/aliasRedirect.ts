import { Effect, Option } from "effect";
import { Headers, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { trustedProxyPeer } from "@shivaedev/identity/server/adapters/local.ts";
import { InvalidAliasHost } from "#InvalidAliasHost.ts";

const WELL_KNOWN = "/.well-known/";

function hostName(host: string) {
	if (!URL.canParse(`http://${host}`)) {
		return undefined;
	}
	const { hostname } = new URL(`http://${host}`);
	return hostname.endsWith(".") ? hostname.slice(0, -1) : hostname;
}

function askedHost(headers: Headers.Headers, peer: Option.Option<string>, fromTrustedProxy: (address: string) => boolean) {
	const forwarded = Option.exists(peer, fromTrustedProxy) ? headers["x-forwarded-host"]?.split(",")[0]?.trim() : undefined;
	const host = forwarded ?? headers.host;
	return host === undefined ? undefined : hostName(host);
}

function aliasOf(entry: string) {
	const name = hostName(entry);
	return name === undefined || (name !== entry && `${name}.` !== entry) ? Effect.fail(new InvalidAliasHost({ host: entry })) : Effect.succeed(name);
}

// Only the path and query come from the request, so an address such as //elsewhere.example cannot name another site.
function onPublicSite(origin: string, address: string) {
	const target = new URL(origin);
	const query = address.indexOf("?");
	target.pathname = query === -1 ? address : address.slice(0, query);
	target.search = query === -1 ? "" : address.slice(query);
	return target;
}

export const aliasRedirect = Effect.fnUntraced(function* (aliasHosts: readonly string[], trustedProxy: string | undefined) {
	const { origin } = yield* publicOrigin;
	const own = hostName(new URL(origin).host);
	const aliases = new Set((yield* Effect.forEach(aliasHosts, aliasOf)).filter((host) => host !== own));
	const fromTrustedProxy = trustedProxyPeer(trustedProxy);
	return <E, R>(app: Effect.Effect<HttpServerResponse.HttpServerResponse, E, R>) =>
		Effect.gen(function* () {
			const request = yield* HttpServerRequest.HttpServerRequest;
			const asked = askedHost(request.headers, request.remoteAddress, fromTrustedProxy);
			if (asked === undefined || !aliases.has(asked)) {
				return yield* app;
			}
			const target = onPublicSite(origin, request.url);
			if (!target.pathname.startsWith(WELL_KNOWN)) {
				return HttpServerResponse.redirect(target, { status: HttpStatus.fromLiteral("PermanentRedirect") });
			}
			// Password managers and Apple read these files on the alias itself and follow no redirect. Without an HTML Accept the SPA shell cannot answer for a missing one.
			const plain = request.modify({ headers: Headers.remove(request.headers, "accept") });
			return yield* Effect.provideService(app, HttpServerRequest.HttpServerRequest, plain);
		});
});
