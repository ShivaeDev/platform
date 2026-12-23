import { Effect } from "effect";
import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { startClient } from "@shivaedev/react/client/start.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { startPhone } from "#test/shell/client/startPhone.tsx";
import type { ShellApp } from "#test/shell/nativeApp.ts";

// The notes app's page on a phone, which says so when the start fails. A later start takes that screen away again.
export function openNotes(nativeApp: ShellApp, app: ClientApp) {
	return startPhone(nativeApp, app).pipe(
		Effect.tapErrorTag("NativeFailed", () =>
			Effect.acquireRelease(
				Effect.sync(() => startClient(<h1>Notes could not start</h1>)),
				(root) => act(Effect.sync(() => root.unmount())),
			),
		),
	);
}
