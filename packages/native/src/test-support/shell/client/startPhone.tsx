import { makeAuth } from "@shivaedev/react/client/adapters/makeAuth.ts";
import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { startClient } from "@shivaedev/react/client/start.ts";
import { push } from "#client/parts/push.ts";
import { startNative } from "#client/startNative.ts";
import { App } from "#test/shell/client/App.tsx";
import { notesClient } from "#test/shell/client/notes.tsx";
import type { ShellApp } from "#test/shell/nativeApp.ts";

// The notes app's phone entry.
export function startPhone(nativeApp: ShellApp, app: ClientApp = notesClient) {
	return startNative(nativeApp, ({ credential }) => startClient(<App app={app} auth={makeAuth({ credential })} />), { push });
}
