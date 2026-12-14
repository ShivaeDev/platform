import type { NativeApp } from "#NativeApp.ts";

// The scheme of the links that open the app. Browsers write a scheme in lower case and Android compares it as written.
export function nativeScheme({ id }: Pick<NativeApp, "id">): string {
	return id.toLowerCase();
}
