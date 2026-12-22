import type { NativeApp } from "#NativeApp.ts";
import { nativeScheme } from "#nativeScheme.ts";

// A tap on a notification opens its route as a link of this scheme, so it takes the way of every other link. No project registers the scheme,
// so neither phone finds the app for such a link in a browser.
export function pushScheme(app: Pick<NativeApp, "id">): string {
	return `${nativeScheme(app)}.push`;
}

export function pushLink(app: Pick<NativeApp, "id">, route: string): string {
	return `${pushScheme(app)}://${route}`;
}
