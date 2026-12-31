import { Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { BrowserHost, BrowserRouter } from "effect/ui/html";
import { notesApp } from "#effectui/App.ts";
import { AppRoute } from "#effectui/routes.ts";
import "#client/main.css";

const root = document.querySelector("#root");
if (root !== null) {
	// Effect UI appends to its container, so the page's outline has to go first.
	root.replaceChildren();
	const page = BrowserHost.mount(notesApp().App, Router.props(AppRoute), root).pipe(Layer.provide(BrowserRouter.layer({ routes: AppRoute })));
	Effect.runFork(Layer.launch(page));
}
