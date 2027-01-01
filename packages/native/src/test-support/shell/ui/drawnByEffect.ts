import { Effect, Layer, Schema, Scope } from "effect";
import { BrowserHost, Html } from "effect/ui/html";
import { messageRoot } from "@shivaedev/client/ui/messageRoot.ts";
import { openWithRetry } from "@shivaedev/client/ui/openWithRetry.ts";
import type { ShellApp } from "#test/shell/nativeApp.ts";
import { startPhone } from "#test/shell/ui/startPhone.ts";

const NotStarted = Html.component({ message: Schema.Never, model: Schema.Null, name: "NotStarted" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.h1("Notes could not start"),
});

// The notes app's page on a phone. Without `retries` it says so when the start fails, and a later start takes that screen away again.
// A Layer that fails takes along what it mounted, so the screen stands in the scope of the story.
export function drawnByEffectUi(appNow: () => ShellApp, retries: boolean, story: Scope.Scope) {
	return () => {
		const app = startPhone(appNow());
		return retries
			? Layer.effectDiscard(Effect.forkScoped(openWithRetry(app), { startImmediately: true }))
			: Layer.tapError(app, () => Scope.provide(BrowserHost.mountEffect(NotStarted, {}, messageRoot()), story));
	};
}
