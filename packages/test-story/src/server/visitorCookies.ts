import * as Duration from "effect/Duration";
import * as Cookies from "effect/http/Cookies";

interface StoredCookie {
	readonly cookie: Cookies.Cookie;
	readonly domain: string;
	readonly expires: number;
	readonly hostOnly: boolean;
	readonly path: string;
}

export interface VisitorCookie {
	readonly domain: string;
	readonly httpOnly: boolean;
	readonly name: string;
	readonly path: string;
	readonly sameSite: "lax" | "none" | "strict" | undefined;
	readonly secure: boolean;
	readonly value: string;
}

function matchesDomain(host: string, domain: string, hostOnly: boolean) {
	return host === domain || (!hostOnly && host.endsWith(`.${domain}`));
}

function scopeCookie(cookie: Cookies.Cookie, url: URL, now: number): StoredCookie | undefined {
	const options = cookie.options;
	const domain = options?.domain?.toLowerCase() ?? url.hostname;
	const hostOnly = options?.domain === undefined;
	if (!matchesDomain(url.hostname, domain, hostOnly) || (options?.secure && url.protocol !== "https:")) {
		return undefined;
	}
	const defaultPath = url.pathname.slice(0, url.pathname.lastIndexOf("/")) || "/";
	const path = options?.path?.startsWith("/") ? options.path : defaultPath;
	const expires = options?.maxAge === undefined ? (options?.expires?.getTime() ?? Number.POSITIVE_INFINITY) : now + Duration.toMillis(options.maxAge);
	return { cookie, domain, expires, hostOnly, path };
}

export function visitorCookies() {
	const stored = new Map<string, StoredCookie>();
	// Answers false when the cookie's scope refuses the URL, so it is neither kept nor sent.
	function store(cookie: Cookies.Cookie, url: URL, now: number) {
		const scoped = scopeCookie(cookie, url, now);
		if (scoped === undefined) {
			return false;
		}
		const key = JSON.stringify([scoped.domain, scoped.path, cookie.name]);
		if (scoped.expires <= now) {
			stored.delete(key);
		} else {
			stored.set(key, scoped);
		}
		return true;
	}
	return {
		header(url: URL, now: number) {
			return [...stored.values()]
				.filter(
					({ cookie, domain, expires, hostOnly, path }) =>
						expires > now
						&& matchesDomain(url.hostname, domain, hostOnly)
						&& (!cookie.options?.secure || url.protocol === "https:")
						&& (url.pathname === path || url.pathname.startsWith(path.endsWith("/") ? path : `${path}/`)),
				)
				.sort((left, right) => right.path.length - left.path.length)
				.map(({ cookie }) => `${cookie.name}=${cookie.valueEncoded}`)
				.join("; ");
		},
		held(now: number): readonly VisitorCookie[] {
			return [...stored.values()]
				.filter(({ expires }) => expires > now)
				.map(({ cookie, domain, path }) => ({
					domain,
					httpOnly: cookie.options?.httpOnly === true,
					name: cookie.name,
					path,
					sameSite: cookie.options?.sameSite,
					secure: cookie.options?.secure === true,
					value: cookie.value,
				}))
				.sort((left, right) => left.domain.localeCompare(right.domain) || left.path.localeCompare(right.path) || left.name.localeCompare(right.name));
		},
		keep(headers: readonly string[], url: URL, now: number) {
			for (const header of headers) {
				for (const cookie of Object.values(Cookies.fromSetCookie(header).cookies)) {
					store(cookie, url, now);
				}
			}
		},
		store,
	};
}
