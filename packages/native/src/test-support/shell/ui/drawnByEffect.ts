import { Effect, Layer, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { BrowserHost, Html } from "effect/ui/html";
import type { AppClient } from "@shivaedev/client/ui/connect.ts";
import { messageRoot } from "@shivaedev/client/ui/messageRoot.ts";
import { openWithRetry } from "@shivaedev/client/ui/openWithRetry.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import type { ConnectedStart } from "@shivaedev/test-kits/native/phonePage.ts";
import type { ShellApp } from "#test/shell/nativeApp.ts";
import { startPhone } from "#test/shell/ui/startPhone.ts";

const NotStarted = Html.component({ message: Schema.Never, model: Schema.Null, name: "NotStarted" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.h1("Notes could not start"),
});

const notesClient = { connect: (client: AppClient, _registry: AtomRegistry.AtomRegistry) => client };

// Everything on the page ends with the scope that it was started in.
const page = { unmount: () => undefined };

// The notes app's page on a phone. Without `retries` it says so when the start fails, and a later start takes that screen away again.
export function drawnByEffectUi(appNow: () => ShellApp, retries: boolean): ConnectedStart<typeof notesClient> {
	return {
		client: () => connectionActivity(notesClient),
		start: ({ connect }) => {
			const app = startPhone(appNow(), connect);
			if (retries) {
				return Effect.as(Effect.forkScoped(openWithRetry(app), { startImmediately: true }), page);
			}
			return Layer.build(app).pipe(
				Effect.tapErrorTag("NativeFailed", () => BrowserHost.mountEffect(NotStarted, {}, messageRoot())),
				Effect.as(page),
			);
		},
	};
}
