import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Cookies from "effect/http/Cookies";
import * as Layer from "effect/Layer";
import { type Rpc, RpcClient, type RpcGroup, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";
import { acquireProxy } from "#server/adapters/makeForwardingProxy.ts";
import type { DomCookie } from "#server/adapters/seedCookies.ts";
import { visitHttp } from "#server/adapters/visitHttp.ts";
import type { ForwardingProxyOptions } from "#server/forwardingProxy.ts";
import { visitorCookies } from "#server/visitorCookies.ts";

export interface HttpVisitorOptions {
	readonly baseUrl?: string;
	readonly edge?: ForwardingProxyOptions;
	readonly headers?: HeadersInit;
}

export type VisitorRequest = Omit<RequestInit, "credentials" | "redirect">;

// A browser sends its page's Origin on every request but a GET or HEAD, and on every WebSocket handshake, together with the cookies it has then.
const WITHOUT_ORIGIN = new Set(["GET", "HEAD"]);
const SAME_SITE = { Lax: "lax", None: "none", Strict: "strict" } as const;

export const httpVisitor = Effect.fnUntraced(function* (upstream: string, options: HttpVisitorOptions = {}) {
	const visit = yield* visitHttp;
	const edge = yield* acquireProxy(upstream, options.edge ?? {}, { presentsForwardedHost: true });
	const cookies = visitorCookies();
	let baseUrl = options.baseUrl ?? upstream;
	const presented = Effect.fnUntraced(function* (url: URL, init: Pick<RequestInit, "headers" | "method">, withOrigin: boolean) {
		const headers = new Headers(options.headers);
		new Headers(init.headers).forEach((value, name) => {
			headers.set(name, value);
		});
		headers.set("x-forwarded-host", url.host);
		headers.set("x-forwarded-proto", url.protocol.slice(0, -1));
		if (withOrigin && !headers.has("origin")) {
			headers.set("origin", url.origin);
		}
		const cookie = cookies.header(url, yield* Clock.currentTimeMillis);
		if (cookie !== "") {
			headers.set("cookie", cookie);
		}
		return headers;
	});
	const request = Effect.fnUntraced(function* (path: string, init: VisitorRequest = {}) {
		const url = new URL(path, baseUrl);
		const headers = yield* presented(url, init, !WITHOUT_ORIGIN.has((init.method ?? "GET").toUpperCase()));
		const response = yield* visit(`${edge.url}${url.pathname}${url.search}`, { ...init, headers });
		cookies.keep(response.headers.getSetCookie(), url, yield* Clock.currentTimeMillis);
		return response;
	});
	const handshake: Record<string, string> = {};
	const dials = Effect.gen(function* () {
		const url = new URL("/rpc", baseUrl);
		Object.assign(handshake, { cookie: "" }, Object.fromEntries(yield* presented(url, {}, true)));
		return `${edge.url.replace(/^http/u, "ws")}${url.pathname}`;
	});
	// The socket pings on live time, as the page's own client does, so a story that passes time keeps its pages connected.
	const protocol = RpcClient.layerProtocolSocket().pipe(
		Layer.provide(Socket.layerWebSocket(dials, { headers: handshake })),
		Layer.provide([layerWebSocketConstructor, RpcSerialization.layerNdjson, Layer.succeed(Clock.Clock, Clock.Clock.defaultValue())]),
	);
	return {
		cookies: () => Effect.map(Clock.currentTimeMillis, (now) => cookies.held(now)),
		follow: (next: string) =>
			Effect.sync(() => {
				edge.forwardTo(next);
				baseUrl = options.baseUrl ?? next;
			}),
		protocol,
		request,
		rpc: Effect.fnUntraced(function* <TRpcs extends Rpc.Any>(group: RpcGroup.RpcGroup<TRpcs>) {
			return yield* RpcClient.make(group).pipe(Effect.provideContext(yield* Layer.build(protocol)));
		}),
		seedCookies: Effect.fnUntraced(function* (seeded: readonly DomCookie[]) {
			const url = new URL(baseUrl);
			const now = yield* Clock.currentTimeMillis;
			for (const { expires, name, sameSite, value, ...scope } of seeded) {
				const cookie = yield* Effect.fromResult(
					Cookies.makeCookie(name, value, {
						...scope,
						...(expires === undefined ? {} : { expires: new Date(expires * 1000) }),
						...(sameSite === undefined ? {} : { sameSite: SAME_SITE[sameSite] }),
					}),
				).pipe(Effect.orDie);
				if (!cookies.store(cookie, url, now)) {
					return yield* Effect.die(
						`The visitor at ${url.origin} would never send the seeded cookie ${name} (domain ${scope.domain ?? url.hostname}, secure ${scope.secure === true}).\nhelp: Mint the session for the visitor's public URL, the baseUrl it was opened with.`,
					);
				}
			}
		}),
	};
});
