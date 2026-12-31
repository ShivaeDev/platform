import { Effect, Layer, Option, Stream } from "effect";
import { type Route, Router } from "effect/ui";
import type { AnyPages } from "#ui/shownPage.ts";

// A page asks for its data once its code is there, so a phone would wait for the one after the other. This has the code of every page
// that a link on the screen leads to, some time after the screen stands.
const AFTER = "1 second";

export function linkedPages(routes: Route.AnyUnion, pages: AnyPages): Layer.Layer<never, never, Router.Router> {
	const load = Effect.suspend(() => {
		const here = [...document.links].filter(({ origin }) => origin === location.origin);
		const tags = new Set(here.flatMap(({ pathname, search }) => Option.toArray(routes.parse(`${pathname}${search}`)).map(({ _tag }) => _tag)));
		return Effect.forEach(tags, (tag) => Effect.ignore(pages[tag]?.load ?? Effect.void), { concurrency: 2, discard: true });
	});
	return Layer.effectDiscard(
		Effect.flatMap(Router.Router, (router) =>
			Stream.make(undefined).pipe(
				Stream.concat(router.changes),
				Stream.debounce(AFTER),
				Stream.runForEach(() => load),
				Effect.forkScoped,
			),
		),
	);
}
