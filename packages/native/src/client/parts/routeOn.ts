import { Result } from "effect";

export interface ShownRoute {
	readonly origin: string;
	readonly route: string;
}

// The scheme and host, which name the page's origin also where the scheme is the app's own and URL's origin says "null".
export function originOf({ host, protocol }: Pick<URL, "host" | "protocol">): string {
	return `${protocol}//${host}`;
}

// The path, query and hash to show again, only on the origin that showed them: a route that leads to another origin, also through two
// slashes, is none. URL.parse is newer than the oldest iPhone the projects support.
export function routeOn(origin: string, { origin: shownOn, route }: ShownRoute): string | undefined {
	const url = shownOn === origin ? Result.getOrUndefined(Result.try(() => new URL(route, origin))) : undefined;
	return url !== undefined && originOf(url) === origin ? `${url.pathname}${url.search}${url.hash}` : undefined;
}
