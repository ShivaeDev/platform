import { RegistryProvider } from "@effect/atom-react";
import * as Atom from "effect/reactivity/Atom";
import { createElement, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { browserTracing } from "#client/adapters/browserTracing.ts";

// One layer for the page: a second start, as after a phone's failed one, shares it instead of sending every trace twice.
const tracing = browserTracing();

function pageRoot(): HTMLElement {
	const found = document.getElementById("root");
	if (found !== null) {
		return found;
	}
	const added = document.createElement("div");
	added.id = "root";
	return document.body.appendChild(added);
}

export function startClient(app: ReactNode): Root {
	const container = pageRoot();
	Atom.runtime.addGlobalLayer(tracing);
	const started = createElement(RegistryProvider, null, app);
	// The build wrote this page's markup into the root, so React attaches to it instead of replacing it.
	if (container.hasAttribute("data-prerendered")) {
		return hydrateRoot(container, started);
	}
	const root = createRoot(container);
	root.render(started);
	return root;
}
