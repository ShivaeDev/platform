import * as Effect from "effect/Effect";
import { pageFetch } from "#server/adapters/pageFetch.ts";
import { trackDomFetch } from "#server/adapters/trackDomFetch.ts";

interface PageTarget {
	readonly fetch: typeof globalThis.fetch;
	readonly location: { href: string };
}

export const domFetch = Effect.fn("BrowserStory.domFetch")(function* (baseUrl: string, target: PageTarget = window) {
	const fetch = documentFetch(new URL(baseUrl), target);
	yield* Effect.acquireRelease(
		Effect.sync(() => pageFetch(baseUrl, fetch)),
		(restore) => Effect.sync(restore),
	);
	return fetch;
});

function documentFetch(base: URL, target: PageTarget) {
	const transport = target.fetch.bind(target);
	return trackDomFetch((input, init) => {
		if (input instanceof Request) {
			const request = new Request(input, init);
			return transport(request.url, {
				body: request.body,
				cache: request.cache,
				credentials: request.credentials,
				headers: [...request.headers],
				method: request.method,
				mode: request.mode,
				redirect: request.redirect,
				referrer: request.referrer,
				referrerPolicy: request.referrerPolicy,
				signal: request.signal,
			});
		}
		return transport(
			typeof input === "string" ? new URL(input, base).href : input,
			init?.headers instanceof Headers ? { ...init, headers: [...init.headers] } : init,
		);
	});
}
