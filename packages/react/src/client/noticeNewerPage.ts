import type { Cause } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import { type NewerPage, newerPage, takeNewerPage } from "@shivaedev/contract/newerPage.ts";
import { newerPageWords } from "#client/newerPageWords.ts";
import type { noticeStore } from "#noticeStore.ts";

// Tells the person of a newer page once, and says so when it could not be taken.
export function noticeNewerPage(store: ReturnType<typeof noticeStore<ReactNode>>, registry: AtomRegistry.AtomRegistry): () => void {
	let dismiss: (() => void) | undefined;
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
			dismiss?.();
			dismiss = undefined;
			if (page !== undefined) {
				registry.set(takeNewerPage, Atom.Reset);
				const { action, ready } = newerPageWords[page.by];
				dismiss = store.publish({ message: ready }, "success", { atom: takeNewerPage, label: action });
			}
		},
		{ immediate: true },
	);
	const stopTaking = registry.subscribe(takeNewerPage, (result) => {
		if (AsyncResult.isFailure(result) && !result.waiting && result.cause !== told) {
			told = result.cause;
			store.publish({ message: "That did not work. Try again later." }, "failure");
		}
	});
	return () => {
		stopPages();
		stopTaking();
	};
}
