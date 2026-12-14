import type { NativeApp } from "#NativeApp.ts";
import { nativeHostname } from "#nativeHostname.ts";

export function nativeOrigins(app: NativeApp): readonly [ios: string, android: string] {
	const hostname = nativeHostname(app);
	return [`capacitor://${hostname}`, `https://${hostname}`];
}
