// Server work and other people of a DOM story share the page's global fetch. A page asks its own origin and can never name its cookies itself.
function fromPage(input: string | URL | Request, init: RequestInit | undefined, origin: string) {
	const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
	return new URL(input instanceof Request ? input.url : input).origin === origin && !headers.has("cookie");
}

export function pageFetch(url: string, page: typeof globalThis.fetch) {
	const { fetch } = globalThis;
	const previousUrl = window.location.href;
	const { origin } = new URL(url);
	window.location.href = url;
	globalThis.fetch = async (input, init) => {
		const address = typeof input === "string" ? new URL(input, window.location.href).href : input;
		return await (fromPage(address, init, origin) ? page : fetch)(address, init);
	};
	return () => {
		globalThis.fetch = fetch;
		window.location.href = previousUrl;
	};
}
