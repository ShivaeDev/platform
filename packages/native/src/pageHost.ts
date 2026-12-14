import { Predicate } from "effect";

export const PAGE_HOST = "shivaedevNativeHost";

// What sync adds to the page of a development build, as a file of its own because a page may forbid scripts inside it.
export function pageHostScript(host: string): string {
	return `globalThis.${PAGE_HOST} = ${JSON.stringify(host)};\n`;
}

// The host on the developer's computer that the page was built for, or undefined in every other page and where there is none.
export function pageHost(): string | undefined {
	const page: unknown = globalThis;
	return Predicate.hasProperty(page, PAGE_HOST) && Predicate.isString(page[PAGE_HOST]) ? page[PAGE_HOST] : undefined;
}
