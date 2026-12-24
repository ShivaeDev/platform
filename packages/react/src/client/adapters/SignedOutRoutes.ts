import { RouterContextProvider, type RouterHistory, RouterProvider } from "@tanstack/react-router";
import { createContext, createElement, type ReactNode, Suspense, use } from "react";
import { useRealAddress } from "#client/adapters/useRealAddress.ts";
import type { ShownPath } from "#client/focusHeading.ts";
import { marketingLocation } from "#client/marketingRoutes.ts";
import type { signedOutRouter } from "#client/signedOutRouter.ts";
import { useRouteHead } from "#client/useRouteHead.ts";

type Router = ReturnType<typeof signedOutRouter>;

export interface SignedOutStart {
	readonly history?: RouterHistory | undefined;
	readonly loaded: Promise<void> | undefined;
	readonly router: Router;
	readonly sent: boolean;
}

// Only a marketing location loads before the session check answers, and `loaded` holds that load: loading any other route would run its guard against a session nobody knows yet.
export function startSignedOut(router: Router, pending: boolean): SignedOutStart {
	const early = pending && marketingLocation(router, router.latestLocation.pathname);
	return { loaded: early ? router.load() : undefined, router, sent: false };
}

const HydratedContext = createContext(false);

export function startSentPage(builtPage: (pathname: string) => Router, history: RouterHistory | undefined): SignedOutStart {
	const router = builtPage((history?.location ?? window.location).pathname);
	return { history, loaded: router.load(), router, sent: true };
}

// TanStack renders no route until it has loaded, so the page suspends on the load: the server's prerender waits for it, and hydration keeps the server's markup until the same routes have loaded here. A page that started early keeps the same elements once the check answers signed out, so React keeps its markup on screen.
function LoadedRoutes({ start }: { readonly start: SignedOutStart }): ReactNode {
	if (start.loaded !== undefined) {
		use(start.loaded);
	}
	const hydrated = useRealAddress(start);
	return createElement(HydratedContext.Provider, { value: hydrated }, createElement(RouterProvider, { router: start.router }));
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
	const linkable = { children: checking, router };
	const waiting = createElement(RouterContextProvider, linkable);
	if (start.loaded !== undefined) {
		return createElement(Suspense, { fallback: waiting }, createElement(LoadedRoutes, { start }));
	}
	return pending ? waiting : createElement(RouterProvider, { router });
}
