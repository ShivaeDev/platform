import { createBrowserHistory } from "@tanstack/react-router";
import { startTransition, useEffect, useState } from "react";
import { handOverTyped } from "#client/adapters/handOverTyped.ts";
import type { SignedOutStart } from "#client/adapters/SignedOutRoutes.ts";

// React hydrates every boundary that is still waiting before a changed context passes through it. So once this change is on the screen the whole page is hydrated, and the router may move to the browser's own address.
export function useRealAddress({ history, router, sent }: SignedOutStart): boolean {
	const [hydrated, setHydrated] = useState(false);
	const [, setMoved] = useState(false);
	useEffect(() => {
		if (sent) {
			startTransition(() => setHydrated(true));
		}
	}, [sent]);
	useEffect(() => {
		if (hydrated) {
			handOverTyped();
			router.update({ ...router.options, history: history ?? createBrowserHistory() });
			void router.load();
			// The router listens to its new history only after it has rendered again.
			setMoved(true);
		}
	}, [history, hydrated, router]);
	return hydrated;
}
