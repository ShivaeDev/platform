import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { runningCommands } from "@shivaedev/contract/runningCommands.ts";
import { unsavedWork } from "@shivaedev/form/unsavedWork.ts";
import { PageUpdateFailed } from "#client/PageUpdateFailed.ts";
import { pageValue } from "#client/pageValue.ts";

// With ready the new page is on the phone and starts at the next start, or at once through takePageUpdate once it waits for nothing.
// With tooOld only a newer app from the store can have the new page.
export type PageUpdate =
	| { readonly status: "none" }
	| { readonly status: "downloading" }
	| { readonly status: "ready"; readonly waitsFor: "nothing" | "typing" | "saving" }
	| { readonly status: "tooOld" };

// A form that saves still holds its text, so the save is named first and nobody is told to save what is on its way.
const waitsFor = Atom.make((get) => {
	if (get(runningCommands)) {
		return "saving";
	}
	return get(unsavedWork) ? "typing" : "nothing";
});

const offered = pageValue<PageUpdate["status"]>("none");
let take: Effect.Effect<void, PageUpdateFailed> = Effect.void;

export const pageUpdate: Atom.Atom<PageUpdate> = Atom.readable((get) => {
	const status = get(offered.atom);
	return status === "ready" ? { status, waitsFor: get(waitsFor) } : { status };
});

export const takePageUpdate = Atom.fn<void>()((_, get) =>
	Effect.suspend(() =>
		offered.get() === "ready" && get.registry.get(waitsFor) !== "nothing"
			? Effect.fail(new PageUpdateFailed({ message: "The update waits, because something on the screen is not saved" }))
			: take,
	),
);

export function offerPageUpdates(update: Effect.Effect<void, PageUpdateFailed>) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			take = update;
			return offered.set;
		}),
		() =>
			Effect.sync(() => {
				take = Effect.void;
				offered.set("none");
			}),
	);
}
