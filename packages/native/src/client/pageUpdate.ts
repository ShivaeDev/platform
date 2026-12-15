import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { PageUpdateFailed } from "#client/PageUpdateFailed.ts";
import { pageValue } from "#client/pageValue.ts";

// With ready the new page is on the phone and starts at the next start, or at once through takePageUpdate unless something is unsaved.
// With tooOld only a newer app from the store can have the new page.
export type PageUpdate =
	| { readonly status: "none" }
	| { readonly status: "downloading" }
	| { readonly status: "ready"; readonly unsaved: boolean }
	| { readonly status: "tooOld" };

const offered = pageValue<PageUpdate["status"]>("none");
const unsavedPlaces = pageValue(0);
let take: Effect.Effect<void, PageUpdateFailed> = Effect.void;

// What the host offers the running app: "none" on the web and in an app without the updates part.
export const pageUpdate: Atom.Atom<PageUpdate> = Atom.readable((get) => {
	const status = get(offered.atom);
	return status === "ready" ? { status, unsaved: get(unsavedPlaces.atom) > 0 } : { status };
});

export const takePageUpdate = Atom.fn<void>()(() =>
	Effect.suspend(() =>
		offered.get() === "ready" && unsavedPlaces.get() > 0
			? Effect.fail(new PageUpdateFailed({ message: "The update waits, because something on the screen is not saved" }))
			: take,
	),
);

export function holdUnsavedWork(): () => void {
	unsavedPlaces.set(unsavedPlaces.get() + 1);
	return () => unsavedPlaces.set(unsavedPlaces.get() - 1);
}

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
