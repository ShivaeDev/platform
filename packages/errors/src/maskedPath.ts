// A path names what was asked for by its words, so a segment with a digit, an @, an escape or a long run of characters is taken for an
// identifier, often of a person, and shown as :id. Replacing one replaces whole occurrences only: `/orders/1` leaves `/orders/12` alone.
const IDENTIFIER = /[\d@%]|^[^/]{33,}$/u;
const PATH_CHARACTER = /[\w.~%@-]/u;

export function isIdentifierSegment(segment: string): boolean {
	return IDENTIFIER.test(segment);
}

export function maskedPath(path: string): string {
	return path
		.split("/")
		.map((segment) => (isIdentifierSegment(segment) ? ":id" : segment))
		.join("/");
}

export function replaceWhole(text: string, part: string, shown: string): string {
	if (part === "") {
		return text;
	}
	let result = "";
	let from = 0;
	for (let at = text.indexOf(part); at !== -1; at = text.indexOf(part, at + part.length)) {
		const before = text[at - 1] ?? "";
		const after = text[at + part.length] ?? "";
		const startsWhole = part.startsWith("/") || !PATH_CHARACTER.test(before);
		if (!(startsWhole && !PATH_CHARACTER.test(after))) {
			continue;
		}
		result += `${text.slice(from, at)}${shown}`;
		from = at + part.length;
	}
	return result + text.slice(from);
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
