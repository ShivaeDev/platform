import { RegistryContext } from "@effect/atom-react";
import { Effect, Result } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import { createRoot, hydrateRoot, type Root, type RootOptions } from "react-dom/client";
import { prerenderedDocument } from "@shivaedev/build/prerenderedDocuments.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { inServerRender } from "@shivaedev/test-story/server/domDocument.ts";
import type { ClientModule } from "#client/module.ts";
import { type PrerenderRouting, prerenderPages } from "#client/prerender.ts";

const INDEX =
	'<!doctype html><html><head><title>Notes</title><meta content="A place for notes" name="description"></head><body><div id="root"></div></body></html>';

// The build has no document, and the router renders other markup when it finds one.
function withoutDocument<A, E>(effect: Effect.Effect<A, E>) {
	const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
	return Effect.acquireUseRelease(
		Effect.sync(() => Reflect.deleteProperty(globalThis, "document")),
		() => effect,
		() => Effect.sync(() => descriptor && Object.defineProperty(globalThis, "document", descriptor)),
	);
}

function onScreen(container: HTMLElement) {
	return [...container.querySelectorAll("h1, [role=alert]")].map(({ textContent }) => textContent).join(" and ");
}

const documentAt = Effect.fnUntraced(function* (modules: readonly ClientModule[], routing: PrerenderRouting, path: string) {
	const pages = yield* inServerRender(withoutDocument(prerenderPages(modules, routing)));
	const page = pages.find((candidate) =>
		new RegExp(`^${candidate.path.replace(/\$\w+/u, "[^/]+")}$`, "u").test(new URL(path, "http://notes.example").pathname),
	);
	return page === undefined ? INDEX : Result.getOrThrow(prerenderedDocument(INDEX, page)).html;
});

// A browser that opens an app with marketing pages: it shows what the server sent and then runs the app over it.
export const sentPage = Effect.fnUntraced(function* (modules: readonly ClientModule[], routing: PrerenderRouting, path: string, early: string) {
	const html = yield* documentAt(modules, routing, path);
	const sent = new DOMParser().parseFromString(html, "text/html");
	const container = document.createElement("div");
	container.innerHTML = sent.getElementById("root")?.innerHTML ?? "";
	const heading = container.querySelector("h1");
	const field = container.querySelector("input");
	if (field !== null) {
		field.value = early;
	}
	const screens = [onScreen(container)];
	function record() {
		const screen = onScreen(container);
		if (screen !== screens.at(-1)) {
			screens.push(screen);
		}
	}
	const observer = new MutationObserver(record);
	function shows(node: ReactNode, options?: RootOptions) {
		const registry = AtomRegistry.make();
		const element = <RegistryContext.Provider value={registry}>{node}</RegistryContext.Provider>;
		const opened = { ...options, onRecoverableError: console.error };
		function starts() {
			if (heading !== null) {
				return hydrateRoot(container, element, opened);
			}
			const root = createRoot(container, opened);
			root.render(element);
			return root;
		}
		return Effect.acquireRelease(
			Effect.promise(async () => {
				document.head.innerHTML = sent.head.innerHTML;
				document.body.append(container);
				observer.observe(container, { characterData: true, childList: true, subtree: true });
				let root: Root | undefined;
				await reactAct(() => {
					root = starts();
				});
				let open = true;
				return {
					container,
					registry,
					unmount: Effect.promise(async () => {
						if (open) {
							open = false;
							observer.disconnect();
							await reactAct(() => root?.unmount());
							registry.dispose();
							container.remove();
						}
					}),
				};
			}),
			(view) => view.unmount,
		);
	}
	return { readout: () => ({ kept: container.querySelector("h1") === heading, screens }), shows };
});
