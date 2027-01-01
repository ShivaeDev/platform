import { Effect, Layer, Option, Stream } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { clearStoredQueries } from "@shivaedev/contract/adapters/storedQueryAccess.ts";
import { forgetSteps } from "@shivaedev/contract/lastSteps.ts";
import { clearDrafts, draftSession } from "#adapters/draftSession.ts";
import { forgetThisPage } from "#adapters/inThisPage.ts";
import { deviceStorage } from "#deviceStorage.ts";
import { pageDrafts } from "#ui/PersonDrafts.ts";
import type { Seated } from "#ui/seatOf.ts";
import { PageRegistry } from "#ui/visitor.ts";

function whoLeft(before: Option.Option<Seated>, { seat }: Seated) {
	return Option.getOrUndefined(Option.filter(before, (earlier) => earlier.seat.left !== seat.left))?.seat.who ?? undefined;
}

// Nothing that somebody typed, read or did is there for the next person. While nobody is signed in, the device keeps nothing of anybody, also
// when their session ended with no page open.
export function forgetsPeople(visitor: Atom.Atom<Seated>): Layer.Layer<never, never, PageRegistry> {
	return Layer.effectDiscard(
		Effect.flatMap(PageRegistry, (page) => {
			const device = page.get(deviceStorage);
			return AtomRegistry.toStream(page, visitor).pipe(
				Stream.zipWithPrevious,
				Stream.runForEach(([before, now]) => {
					const gone = whoLeft(before, now);
					if (gone !== undefined) {
						forgetSteps();
						forgetThisPage();
					}
					if (now._tag === "SignedOut" && Option.getOrUndefined(before)?._tag !== "SignedOut") {
						clearDrafts(page.get(pageDrafts));
						return Effect.provide(clearStoredQueries(), device);
					}
					if (gone === undefined) {
						return Effect.void;
					}
					draftSession(gone, page.get(pageDrafts)).drop();
					return Effect.provide(clearStoredQueries(gone), device);
				}),
				Effect.forkScoped,
			);
		}),
	);
}
