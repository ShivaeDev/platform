import { Effect } from "effect";
import { returnPath } from "@shivaedev/client/returnPath.ts";
import { accountRoutes } from "#accountRoutes.ts";

const NO_ORIGIN = "http://origin.invalid";

export function pageAddress() {
	const { hash, href, pathname, search } = window.location;
	return { hash: hash.slice(1), href, pathname, search };
}

// Where a mail that is asked for on this page leads back to. The page behind a mail has nothing left to do.
export const pagePath = Effect.sync(() => {
	const { pathname, search } = pageAddress();
	// A provider's refusal stands at the end of the address, and is over by the time that somebody opens the mail.
	return pathname === accountRoutes.ConfirmEmail.path ? "/" : `${pathname}${search.replace(/[?&]error=.*$/u, "")}`;
});

export function downloadsFrom(url: URL) {
	return Effect.sync(() => window.location.assign(url.href));
}

export function wantedPage(target: string | undefined) {
	return returnPath(target ?? "/", NO_ORIGIN);
}

export function askedPage() {
	return wantedPage(new URLSearchParams(pageAddress().search).get("returnTo") ?? undefined);
}
