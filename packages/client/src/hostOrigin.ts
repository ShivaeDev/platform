import { namedHost } from "@shivaedev/contract/namedHost.ts";

// A build renders pages without a window, and nothing it renders calls the host.
export function hostOrigin(): string {
	return namedHost()?.origin ?? (typeof window === "undefined" ? "http://localhost" : window.location.origin);
}

// An installed app's page comes from its bundle, so its host is another origin than its own. Whoever installed the app knows what it is, so
// signed out it opens on sign-in.
export function installedPage(): boolean {
	const host = namedHost();
	return host !== undefined && host.origin !== window.location.origin;
}
