import { RegistryProvider } from "@effect/atom-react";
import { Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { createElement, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { browserTracing } from "#client/adapters/browserTracing.ts";

interface StartClientOptions {
	readonly serviceName?: string;
}

let serviceName: string | undefined;
// One layer for the page: a second start, as after a phone's failed one, shares it instead of tracing twice.
const tracing = Layer.suspend(() => browserTracing({ serviceName }));
const roots = new WeakMap<Element, Root>();

function render(container: Element, app: ReactNode): Root {
	const known = roots.get(container);
	// The build wrote this page's markup into the root, so React attaches to it instead of replacing it.
	if (known === undefined && container.hasAttribute("data-prerendered")) {
		return hydrateRoot(container, app);
	}
	const root = known ?? createRoot(container);
	root.render(app);
	return root;
}

export function startClient(app: ReactNode, options: StartClientOptions = {}): Root {
	const container = document.getElementById("root");
	if (container === null) {
		throw new Error('The page has no element with the id "root" to show the app in');
	}
	serviceName = options.serviceName;
	Atom.runtime.addGlobalLayer(tracing);
	const root = render(container, createElement(RegistryProvider, null, app));
	roots.set(container, root);
	return root;
}
