import { Effect, Layer, Record } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type Route, Router } from "effect/ui";
import { watched } from "#ui/answers.ts";
import { decide, type Visitor } from "#ui/decide.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { PageRegistry } from "#ui/visitor.ts";

interface AnyRoute {
	readonly _tag: string;
}
type Routes = Route.Union<Record<string, Route.Any>>;

// Reads what a page waits for before it opens: when a finger or the pointer is on a link to it, or when somebody goes there. The queries stay
// until the next page is on its way, so the page that opens finds them.
export function pagesAhead(routes: Routes, pages: AnyPages, visitor: Atom.Atom<Visitor>) {
	const readers = new Set<(route: AnyRoute) => void>();
	const reads = Layer.effectDiscard(
		Effect.gen(function* () {
			const registry = yield* AtomRegistry.AtomRegistry;
			const visitors = yield* PageRegistry;
			let release: () => void = () => undefined;
			function read(route: AnyRoute) {
				const page = pages[route._tag];
				const shows = page !== undefined && decide(page.audience, visitors.get(visitor), "/", false)._tag === "Show";
				const queries = shows ? Object.values(page.queries?.(route) ?? {}) : [];
				const held = queries.map((query) => registry.mount(watched(query)));
				release();
				release = () => {
					for (const leave of held) {
						leave();
					}
				};
			}
			yield* Effect.acquireRelease(
				Effect.sync(() => readers.add(read)),
				() => Effect.sync(() => readers.delete(read)),
			);
		}),
	);
	const declared = Router.prefetch(
		routes,
		Record.map(pages, () => (route: AnyRoute) => {
			for (const read of readers) {
				read(route);
			}
			return [];
		}),
	);
	return { declared, reads };
}
