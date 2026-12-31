import { Effect } from "effect";
import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { startClient } from "@shivaedev/react/client/start.ts";
import { startWithRetry } from "@shivaedev/react/client/startWithRetry.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import type { ConnectedStart } from "@shivaedev/test-kits/native/phonePage.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { notesClient } from "#test/shell/client/notes.tsx";
import { startPhone } from "#test/shell/client/startPhone.tsx";
import type { ShellApp } from "#test/shell/nativeApp.ts";

// The notes app's page on a phone, which says so when the start fails. A later start takes that screen away again.
function openNotes(nativeApp: ShellApp, app: ClientApp) {
	return startPhone(nativeApp, app).pipe(
		Effect.tapErrorTag("NativeFailed", () =>
			Effect.acquireRelease(
				Effect.sync(() => startClient(<h1>Notes could not start</h1>)),
				(root) => act(Effect.sync(() => root.unmount())),
			),
		),
	);
}

// The notes app's page as its entry runs it, which offers another start after a failed one.
const keepsOpeningNotes = Effect.fnUntraced(function* (nativeApp: ShellApp, app: ClientApp) {
	yield* Effect.forkScoped(startWithRetry(startPhone(nativeApp, app)), { startImmediately: true });
	return { unmount: () => startClient(null).unmount() };
});

export function drawnByReact(appNow: () => ShellApp, retries: boolean): ConnectedStart<ClientApp> {
	return {
		client: () => connectionActivity(notesClient),
		start: (client) => (retries ? keepsOpeningNotes(appNow(), client) : openNotes(appNow(), client)),
	};
}
