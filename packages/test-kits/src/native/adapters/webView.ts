import * as NodeWs from "@effect/platform-node/NodeWS";
import { Deferred, Effect, Stream, SubscriptionRef } from "effect";
import { type ShellPreflight, webViewPreflight } from "#native/adapters/webViewPreflight.ts";

export interface WebViewOptions {
	readonly host: string;
	readonly hostOrigin: string;
	readonly pageOrigin: string;
	readonly requested: (path: string) => void;
}

const SAFE_HEADERS = new Set(["cache-control", "content-language", "content-length", "content-type", "expires", "last-modified", "pragma"]);

function readable(response: Response, pageOrigin: string, url: string) {
	if (response.headers.get("access-control-allow-origin") !== pageOrigin) {
		throw new TypeError(`The WebView keeps ${url}'s answer from a page on ${pageOrigin}`);
	}
	const exposed = new Set((response.headers.get("access-control-expose-headers") ?? "").split(",").map((name) => name.trim().toLowerCase()));
	const headers = [...response.headers].filter(([name]) => SAFE_HEADERS.has(name) || exposed.has(name));
	return new Response(response.body, { headers, status: response.status, statusText: response.statusText });
}

interface Hold {
	readonly arrived: Deferred.Deferred<void>;
	readonly released: Deferred.Deferred<void>;
}

interface Network {
	readonly holds: Map<string, Hold>;
	readonly pending: SubscriptionRef.SubscriptionRef<number>;
}

function openPage({ host, hostOrigin, pageOrigin, requested }: WebViewOptions, { holds, pending }: Network) {
	const previous = { fetch: globalThis.fetch, socket: globalThis.WebSocket, url: window.location.href };
	const preflights: ShellPreflight[] = [];
	function reached(url: string) {
		return url.replace(hostOrigin, host);
	}
	window.location.href = `${pageOrigin}/`;
	// The document's history outlives a story, and its entry would still hold the last page's address and state.
	window.history.replaceState(null, "", "/");
	async function send(url: string, request: Request) {
		const headers = new Headers(request.headers);
		headers.set("origin", pageOrigin);
		await webViewPreflight(previous.fetch, preflights, pageOrigin, request.url, { headers, method: request.method });
		const body = request.body === null ? null : await request.arrayBuffer();
		const response = await previous.fetch(request.url, { body, headers, method: request.method, redirect: request.redirect, signal: request.signal });
		const { pathname } = new URL(url);
		const hold = holds.get(pathname);
		if (hold !== undefined) {
			holds.delete(pathname);
			await Effect.runPromise(Effect.andThen(Deferred.succeed(hold.arrived, undefined), Deferred.await(hold.released)), { signal: request.signal });
		}
		return readable(response, pageOrigin, url);
	}
	function addressOf(input: Parameters<typeof fetch>[0]) {
		const url = input instanceof Request ? input.url : String(input);
		const { origin, pathname } = new URL(url, pageOrigin);
		return { origin, pathname, url };
	}
	globalThis.fetch = async (input, init) => {
		const { origin, pathname, url } = addressOf(input);
		if (origin !== hostOrigin) {
			return previous.fetch(input, init);
		}
		Effect.runSync(SubscriptionRef.update(pending, (count) => count + 1));
		requested(pathname);
		try {
			return await send(url, new Request(reached(url), input instanceof Request ? new Request(input, init) : init));
		} finally {
			Effect.runSync(SubscriptionRef.update(pending, (count) => count - 1));
		}
	};
	class PageSocket extends NodeWs.WebSocket {
		constructor(url: string | URL, protocols?: string | string[]) {
			super(reached(String(url).replace(/^ws/u, "http")).replace(/^http/u, "ws"), protocols, { origin: pageOrigin });
		}
	}
	Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: PageSocket, writable: true });
	return () => {
		// React lets go of a closed page half a second later, and the traces it sends then belong to no story.
		globalThis.fetch = async (input, init) =>
			addressOf(input).origin === hostOrigin ? new Response(null, { status: 204 }) : previous.fetch(input, init);
		Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: previous.socket, writable: true });
		window.location.href = previous.url;
	};
}

export const webView = Effect.fn("NativeStory.webView")(function* (options: WebViewOptions) {
	const holds = new Map<string, Hold>();
	const pending = yield* SubscriptionRef.make(0);
	yield* Effect.acquireRelease(
		Effect.sync(() => openPage(options, { holds, pending })),
		(close) => Effect.sync(close),
	);
	return {
		holdsNextAnswer: (path: string) =>
			Effect.sync(() => {
				const hold = { arrived: Deferred.makeUnsafe<void>(), released: Deferred.makeUnsafe<void>() };
				holds.set(path, hold);
				return { arrived: Deferred.await(hold.arrived), release: Effect.asVoid(Deferred.succeed(hold.released, undefined)) };
			}),
		pending: SubscriptionRef.changes(pending).pipe(Stream.map((count) => count > 0)),
	};
});
