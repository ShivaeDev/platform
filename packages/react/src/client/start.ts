import { RegistryProvider } from "@effect/atom-react";
import { createElement, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { pageRoot } from "@shivaedev/client/adapters/pageRoot.ts";
import { tracePage } from "@shivaedev/client/adapters/tracePage.ts";

interface StartClientOptions {
	readonly serviceName?: string;
}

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
	const container = pageRoot();
	tracePage(container, options);
	const root = render(container, createElement(RegistryProvider, null, app));
	roots.set(container, root);
	return root;
}
