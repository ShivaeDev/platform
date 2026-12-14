import { namedHost } from "@shivaedev/contract/namedHost.ts";

export function hostOrigin(): string {
	return namedHost()?.origin ?? window.location.origin;
}

// An installed app's page comes from its bundle, so its host is another origin than its own. Whoever installed the app knows what it is, so
// signed out it opens on sign-in.
export function installedPage(): boolean {
	const host = namedHost();
	return host !== undefined && host.origin !== window.location.origin;
}
