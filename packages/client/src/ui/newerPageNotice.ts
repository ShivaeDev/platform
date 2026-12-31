import { type Cause, Effect, Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type NewerPage, newerPage, takeNewerPage } from "@shivaedev/contract/newerPage.ts";
import { afterRead } from "#adapters/afterRead.ts";
import { newerPageWords } from "#newerPageWords.ts";
import { Notices } from "#ui/Notices.ts";

const NEWER = "newer page";
const NOT_TAKEN = "newer page not taken";

// Tells the person of a newer page once, and says so when it could not be taken.
export const newerPageNotice: Layer.Layer<never, never, AtomRegistry.AtomRegistry | Notices> = Layer.effectDiscard(
	Effect.gen(function* () {
		const registry = yield* AtomRegistry.AtomRegistry;
		const notices = yield* Notices;
		let shown: NewerPage | undefined;
		let told: Cause.Cause<unknown> | undefined;
		const stopPages = registry.subscribe(
			newerPage,
			(page) => {
				// The same page found again is no news, so a notice that the person dismissed stays away.
				if (page?.version === shown?.version && page?.by === shown?.by) {
					return;
				}
				shown = page;
				if (page === undefined) {
					afterRead(notices.close(NEWER));
					return;
				}
				registry.set(takeNewerPage, Atom.Reset);
				const post = notices.post({ about: "newVersion", button: "newerPage", id: NEWER, kind: "success", message: newerPageWords[page.by].ready });
				afterRead(Effect.andThen(notices.close(NEWER), post));
			},
			{ immediate: true },
		);
		const stopTaking = registry.subscribe(takeNewerPage, (result) => {
			if (AsyncResult.isFailure(result) && !result.waiting && result.cause !== told) {
				told = result.cause;
				afterRead(notices.post({ id: NOT_TAKEN, kind: "failure", message: "That did not work. Try again later." }));
			}
		});
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				stopPages();
				stopTaking();
			}),
		);
	}),
);
