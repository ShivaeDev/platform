import type { NativeApp } from "#NativeApp.ts";

// Android answers every request to the page's own hostname from the app's bundle, so the page never takes the host's name.
export function nativeOrigins({ origin }: NativeApp): readonly [ios: string, android: string] {
	const hostname = `app.${new URL(origin).hostname.replace(/^www\./u, "")}`;
	return [`capacitor://${hostname}`, `https://${hostname}`];
}
