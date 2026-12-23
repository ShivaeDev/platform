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

export function startClient(app: ReactNode, options: StartClientOptions = {}): Root {
	const container = document.getElementById("root") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "root" }));
	serviceName = options.serviceName;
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
