import { Effect } from "effect";

// What stands in the address bar. Better Auth and the browser's own downloads need the real address, which a route does not have.
export function pageAddress() {
	const { hash, href, pathname, search } = window.location;
	return { hash: hash.slice(1), href, pathname, search };
}

export const pagePath = Effect.sync(() => pageAddress().pathname);

export function downloadsFrom(url: URL) {
	return Effect.sync(() => window.location.assign(url.href));
}
