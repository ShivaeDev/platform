import { Result } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { nativeScheme } from "#nativeScheme.ts";
import { pushScheme } from "#pushLink.ts";

// URL.parse and URL.canParse are newer than the oldest iPhone the projects support.
function parsed(link: string, base?: string): URL | undefined {
	return Result.getOrUndefined(Result.try(() => new URL(link, base)));
}

function matches(link: string, pathname: string) {
	return link.endsWith("/*") ? pathname.startsWith(link.slice(0, -1)) : pathname === link;
}

// A path that starts with two slashes names another host, and its dots can hide them, so the slashes go once the dots are resolved.
function pathOn({ hash, search }: URL, path: string, origin: string) {
	const resolved = parsed(`/${path.replace(/^[/\\]+/u, "")}`, origin);
	return resolved === undefined ? undefined : `/${resolved.pathname.replace(/^\/+/u, "")}${search}${hash}`;
}

export function linkPath(app: NativeApp, link: string): string | undefined {
	const url = parsed(link);
	if (url === undefined) {
		return undefined;
	}
	if (url.origin === app.origin) {
		const declared = app.association?.links?.some((each) => matches(each, url.pathname)) === true;
		return declared ? pathOn(url, url.pathname, app.origin) : undefined;
	}
	if (app.parts?.push !== undefined && url.protocol === `${pushScheme(app)}:`) {
		return pathOn(url, url.pathname, app.origin);
	}
	const scheme = nativeScheme(app);
	if (app.appScheme === undefined || ![`${scheme}:`, `${scheme}.debug:`].includes(url.protocol)) {
		return undefined;
	}
	return pathOn(url, `${url.hostname}${url.pathname}`, app.origin);
}
