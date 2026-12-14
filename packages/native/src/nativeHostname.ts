import type { NativeApp } from "#NativeApp.ts";

// Android answers every request to the page's own hostname from the app's bundle, so the page never takes the host's name.
export function nativeHostname({ origin }: Pick<NativeApp, "origin">): string {
	return `app.${new URL(origin).hostname.replace(/^www\./u, "")}`;
}
