import { defaultParseSearch, defaultStringifySearch } from "@tanstack/react-router";

type Search = Readonly<Record<string, unknown>>;

function text(value: unknown): string {
	return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function sameValues(one: Search, other: Search): boolean {
	const values = Object.entries(one).filter(([, value]) => value !== undefined);
	return values.length === Object.keys(other).length && values.every(([key, value]) => key in other && text(value) === text(other[key]));
}

// The signature of a signed link covers its exact escapes, so the address stays as it was written while its values stay the same. A page may read a number as text.
export function writtenSearch() {
	let values: Search = {};
	let written = "";
	return {
		parseSearch: (search: string) => {
			values = defaultParseSearch(search);
			written = search;
			return values;
		},
		stringifySearch: (search: Search) => (sameValues(search, values) ? written : defaultStringifySearch(search)),
	};
}
