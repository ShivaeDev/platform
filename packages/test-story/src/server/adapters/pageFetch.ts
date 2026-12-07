import * as Effect from "effect/Effect";

function target(input: Parameters<typeof globalThis.fetch>[0]) {
	return input instanceof Request ? new URL(input.url) : new URL(input, window.location.href);
}

export function pageFetch(url: string, pending: (busy: boolean) => Effect.Effect<void>) {
	const fetch = globalThis.fetch;
	const previousUrl = window.location.href;
	window.location.href = url;
	let active = 0;
	globalThis.fetch = async (input, init) => {
		const resolved = typeof input === "string" ? new URL(input, window.location.href) : input;
		// Server work in a DOM story shares this global fetch, so only requests to the page's own origin are the page's work.
		if (target(input).origin !== window.location.origin) {
			return fetch(resolved, init);
		}
		active += 1;
		Effect.runSync(pending(true));
		try {
			return await fetch(resolved, init);
		} finally {
			active -= 1;
			Effect.runSync(pending(active > 0));
		}
	};
	return () => {
		globalThis.fetch = fetch;
		window.location.href = previousUrl;
	};
}
