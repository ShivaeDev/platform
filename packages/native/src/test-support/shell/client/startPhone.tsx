import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { startNative } from "#client/startNative.ts";
import { makeAuth } from "#test/shell/client/auth.ts";
import { startApp } from "#test/shell/client/startApp.tsx";
import type { ShellApp } from "#test/shell/nativeApp.ts";

// The notes app's phone entry.
export function startPhone(container: Element, nativeApp: ShellApp, app?: ClientApp) {
	return startNative(nativeApp, ({ credential }) => startApp(container, makeAuth({ baseUrl: nativeApp.origin, credential }), app));
}
