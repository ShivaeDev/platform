import { Result } from "effect";

// A return location comes from the URL, so only a path on the app's own origin is followed; anything else lands on /.
// Origins are compared by their parts, because URL gives none for the capacitor: scheme that an installed app's page has on iOS.
export function returnPath(target: string, page: string): string {
	const { host, protocol } = new URL(page);
	// URL.parse and URL.canParse are newer than browsers people still sign in with.
	const url = Result.getOrUndefined(Result.try(() => new URL(target, new URL("/", page))));
	const local = url !== undefined && url.protocol === protocol && url.host === host && !url.pathname.startsWith("//");
	return local ? `${url.pathname}${url.search}${url.hash}` : "/";
}
