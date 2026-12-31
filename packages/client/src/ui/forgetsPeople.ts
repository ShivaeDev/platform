import { Effect, Layer, Stream } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { clearStoredQueries } from "@shivaedev/contract/adapters/storedQueryAccess.ts";
import { clearDrafts } from "#adapters/draftSession.ts";
import { deviceStorage } from "#deviceStorage.ts";
import type { Visitor } from "#ui/decide.ts";
import { pageDrafts } from "#ui/PersonDrafts.ts";
import { PageRegistry } from "#ui/visitor.ts";

// While nobody is signed in, nothing that somebody typed or read stays on the device, also when their session ended with no page open.
export function forgetsPeople(visitor: Atom.Atom<Visitor>): Layer.Layer<never, never, PageRegistry> {
	return Layer.effectDiscard(
		Effect.flatMap(PageRegistry, (page) =>
			AtomRegistry.toStream(page, visitor).pipe(
				Stream.map(({ _tag }) => _tag === "SignedOut"),
				Stream.changes,
				Stream.filter((isNobody) => isNobody),
				Stream.runForEach(() => {
					clearDrafts(page.get(pageDrafts));
					return Effect.provide(clearStoredQueries(), page.get(deviceStorage));
				}),
				Effect.forkScoped,
			),
		),
	);
}
