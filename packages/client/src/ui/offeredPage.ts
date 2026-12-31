import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { newerPage, takeNewerPage } from "@shivaedev/contract/newerPage.ts";
import { newerPageWords } from "#newerPageWords.ts";

export interface OfferedPage {
	readonly action: string;
	readonly taking: boolean;
}

const offered = Atom.make((get): OfferedPage | undefined => {
	const page = get(newerPage);
	return page && { action: newerPageWords[page.by].action, taking: get(takeNewerPage).waiting };
});

// The newer page that the browser or the phone found, and how a view asks for it.
export const Offered = UiAtom.share(offered, { name: "OfferedPage" });
export const Taken = UiAtom.share(takeNewerPage, { name: "TakenPage" });
