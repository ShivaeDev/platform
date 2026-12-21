// A path names what was asked for by its words, so a segment with a digit, an @, an escape or a long run of characters is taken for an
// identifier, often of a person, and shown as :id.
const IDENTIFIER = /[\d@%]|^[^/]{33,}$/u;

export function maskedPath(path: string): string {
	return path
		.split("/")
		.map((segment) => (IDENTIFIER.test(segment) ? ":id" : segment))
		.join("/");
}

// A route the request matched names the path without its parameters; a wildcard route names nothing, so the path itself is masked.
export function maskedAddress(address: string, route?: string): string {
	const path = route === undefined || route.includes("*") ? undefined : route;
	if (address.startsWith("/")) {
		const end = address.search(/[?#]/u);
		const pathname = end === -1 ? address : address.slice(0, end);
		return `${path ?? maskedPath(pathname)}${end === -1 ? "" : address.slice(end)}`;
	}
	if (!URL.canParse(address)) {
		return address;
	}
	const url = new URL(address);
	return `${url.protocol}//${url.host}${path ?? maskedPath(url.pathname)}${url.search}${url.hash}`;
}
