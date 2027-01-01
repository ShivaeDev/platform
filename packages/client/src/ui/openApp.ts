import { Layer } from "effect";
import type { Router } from "effect/ui";
import { BrowserRouter } from "effect/ui/html";
import { browserErrors } from "#adapters/browserErrors.ts";
import { pageRoot } from "#adapters/pageRoot.ts";
import { tracePage } from "#adapters/tracePage.ts";
import type { SessionApp } from "#ui/sessionApp.ts";

export interface OpenAppOptions {
	readonly serviceName?: string;
}

// Shows the app in the page for as long as the Layer lives: `openApp(app).pipe(Layer.launch, Effect.runFork)`.
export function openApp<R>(
	{ linked, mountIn, routes }: SessionApp<R>,
	options: OpenAppOptions = {},
): Layer.Layer<never, never, Exclude<R, Router.Services>> {
	return Layer.suspend(() => {
		const root = pageRoot();
		tracePage(root, options);
		return Layer.merge(browserErrors, Layer.provide(Layer.merge(mountIn(root), linked), BrowserRouter.layer({ routes })));
	});
}
