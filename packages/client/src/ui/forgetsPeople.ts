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

function signsOut(before: Option.Option<Seated>, now: Seated) {
	return now._tag === "SignedOut" && Option.getOrUndefined(before)?._tag !== "SignedOut";
}

// At once, so it is gone before the page shows the next person.
function forgetsAtOnce(page: AtomRegistry.AtomRegistry, visitor: Atom.Atom<Seated>) {
	let before = Option.none<Seated>();
	return page.subscribe(
		visitor,
		(now) => {
			const gone = whoLeft(before, now);
			if (gone !== undefined) {
				forgetSteps();
				forgetThisPage();
			}
			if (signsOut(before, now)) {
				clearDrafts(page.get(pageDrafts));
			} else if (gone !== undefined) {
				draftSession(gone, page.get(pageDrafts)).drop();
			}
			before = Option.some(now);
		},
		{ immediate: true },
	);
}

// Nothing that somebody typed, read or did is there for the next person. While nobody is signed in, the device keeps nothing of anybody, also
// when their session ended with no page open.
export function forgetsPeople(visitor: Atom.Atom<Seated>): Layer.Layer<never, never, PageRegistry> {
	return Layer.effectDiscard(
		Effect.gen(function* () {
			const page = yield* PageRegistry;
			const device = page.get(deviceStorage);
			yield* Effect.acquireRelease(
				Effect.sync(() => forgetsAtOnce(page, visitor)),
				(stop) => Effect.sync(stop),
			);
			yield* AtomRegistry.toStream(page, visitor).pipe(
				Stream.zipWithPrevious,
				Stream.runForEach(([before, now]) => {
					if (signsOut(before, now)) {
						return Effect.provide(clearStoredQueries(), device);
					}
					const gone = whoLeft(before, now);
					return gone === undefined ? Effect.void : Effect.provide(clearStoredQueries(gone), device);
				}),
				Effect.forkScoped,
			);
		}),
	);
}
