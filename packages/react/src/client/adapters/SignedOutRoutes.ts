import { RouterContextProvider, RouterProvider } from "@tanstack/react-router";
import { createElement, type ReactNode, Suspense, use } from "react";
import { useBackClosesDialog } from "#client/adapters/useBackClosesDialog.ts";
import type { ShownPath } from "#client/focusHeading.ts";
import { marketingLocation } from "#client/marketingRoutes.ts";
import type { signedOutRouter } from "#client/signedOutRouter.ts";
import { useRouteHead } from "#client/useRouteHead.ts";

export interface SignedOutStart {
	readonly loaded: Promise<void> | undefined;
	readonly router: ReturnType<typeof signedOutRouter>;
}

// Only a marketing location loads before the session check answers, and `loaded` holds that load: loading any other route would run its guard against a session nobody knows yet.
export function startSignedOut(router: SignedOutStart["router"], pending: boolean): SignedOutStart {
	const early = pending && marketingLocation(router, router.latestLocation.pathname);
	return { loaded: early ? router.load() : undefined, router };
}

// TanStack renders no route until it has loaded, so the page suspends on the load: the server's prerender waits for it, and hydration keeps the server's markup until the same routes have loaded here. A page that started early keeps the same elements once the check answers signed out, so React keeps its markup on screen.
function LoadedRoutes({ start }: { readonly start: SignedOutStart }): ReactNode {
	if (start.loaded !== undefined) {
		use(start.loaded);
	}
	return createElement(RouterProvider, { router: start.router });
}

export function SignedOutRoutes({
	checking,
	pending,
	shownRef,
	start,
}: {
	readonly checking: ReactNode;
	readonly pending: boolean;
	readonly shownRef: ShownPath;
	readonly start: SignedOutStart;
}): ReactNode {
	const { router } = start;
	useRouteHead(router, shownRef);
	useBackClosesDialog(router);
	const linkable = { children: checking, router };
	const waiting = createElement(RouterContextProvider, linkable);
	if (start.loaded !== undefined) {
		return createElement(Suspense, { fallback: waiting }, createElement(LoadedRoutes, { start }));
	}
	return pending ? waiting : createElement(RouterProvider, { router });
}
