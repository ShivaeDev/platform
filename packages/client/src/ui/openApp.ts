import { Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { BrowserRouter } from "effect/ui/html";
import { browserErrors } from "#adapters/browserErrors.ts";
import { browserTracing } from "#adapters/browserTracing.ts";
import { pageRoot } from "#adapters/pageRoot.ts";
import type { SessionApp } from "#ui/sessionApp.ts";

export interface OpenAppOptions {
	readonly serviceName?: string;
}

// Shows the app in the page for as long as the Layer lives: `openApp(app).pipe(Layer.launch, Effect.runFork)`.
export function openApp<R>({ mountIn, routes }: SessionApp<R>, options: OpenAppOptions = {}): Layer.Layer<never, never, Exclude<R, never>> {
	return Layer.suspend(() => {
		const root = pageRoot();
		// The page shows an outline until the app is there, and Effect UI adds to what it finds.
		root.replaceChildren();
		Atom.runtime.addGlobalLayer(browserTracing(options));
		return Layer.merge(browserErrors, Layer.provide(mountIn(root), BrowserRouter.layer({ routes })));
	});
}
