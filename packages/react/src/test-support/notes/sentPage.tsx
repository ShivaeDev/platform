import { RegistryContext } from "@effect/atom-react";
import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import { createRoot, hydrateRoot, type Root, type RootOptions } from "react-dom/client";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import type { ClientModule } from "#client/module.ts";
import { type PrerenderRouting, prerenderPages } from "#client/prerender.ts";
import { sentDocument } from "#test/notes/sentDocument.ts";

// A browser that opens an app with marketing pages: it shows what the server sent and then runs the app over it.
export const sentPage = Effect.fnUntraced(function* (modules: readonly ClientModule[], routing: PrerenderRouting, path: string, early: string) {
	const { arrives, container, isFinished, leaves, readout } = yield* sentDocument(prerenderPages(modules, routing), path, early);
	function shows(node: ReactNode, options?: RootOptions) {
		const registry = AtomRegistry.make();
		const element = <RegistryContext.Provider value={registry}>{node}</RegistryContext.Provider>;
		const opened = { ...options, onRecoverableError: console.error };
		function starts() {
			if (isFinished) {
				return hydrateRoot(container, element, opened);
			}
			const root = createRoot(container, opened);
			root.render(element);
			return root;
		}
		return Effect.acquireRelease(
			Effect.promise(async () => {
				arrives();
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
							leaves();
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
	return { readout, shows };
});
