// Server work and other people of a DOM story share the page's global fetch. A page asks its own origin and can never name its cookies itself.
function fromPage(input: string | URL | Request, init: RequestInit | undefined, origin: string) {
	const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
	return new URL(input instanceof Request ? input.url : input).origin === origin && !headers.has("cookie");
}

// The modules of an app are loaded before the story has a host, and may have noted the address that the page had then.
const LOADED_AT = typeof window === "undefined" ? undefined : window.location.origin;

export function pageFetch(url: string, page: typeof globalThis.fetch) {
	const { fetch } = globalThis;
	const previousUrl = window.location.href;
	const { origin } = new URL(url);
	window.location.href = url;
	globalThis.fetch = async (input, init) => {
		const address = input instanceof Request ? input : new URL(input, window.location.href);
		if (address instanceof URL && address.origin === LOADED_AT) {
			address.host = new URL(origin).host;
		}
		return await (fromPage(address, init, origin) ? page : fetch)(address, init);
	};
	return () => {
		globalThis.fetch = fetch;
		window.location.href = previousUrl;
	};
}
