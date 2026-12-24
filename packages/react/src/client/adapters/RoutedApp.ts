import { RegistryContext } from "@effect/atom-react";
import { type RouterHistory, RouterProvider } from "@tanstack/react-router";
import { createElement, type ReactNode, Suspense, use, useContext, useLayoutEffect, useRef, useState } from "react";
import { useBackClosesDialog } from "#client/adapters/useBackClosesDialog.ts";
import type { AppConnection } from "#client/app.ts";
import type { ShownPath } from "#client/focusHeading.ts";
import type { RegisteredSession } from "#client/module.ts";
import { type SessionRouting, sessionRouter } from "#client/sessionRouter.ts";
import { useRouteHead } from "#client/useRouteHead.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

export interface RoutedProps extends SessionRouting {
	readonly connection: AppConnection;
	readonly history: RouterHistory | undefined;
	readonly onShown: () => void;
	readonly preload: boolean;
	readonly session: RegisteredSession | null | undefined;
	readonly shownRef: ShownPath;
}

type SessionRouter = ReturnType<typeof sessionRouter>;

// The routes render in the commit that follows their load, and the layout effect tells the sent page to go in that same commit, before the browser paints.
function ShownRoutes({
	loaded,
	onShown,
	router,
}: {
	readonly loaded: Promise<void>;
	readonly onShown: () => void;
	readonly router: SessionRouter;
}): ReactNode {
	use(loaded);
	const shown = useLatestCallback(onShown);
	useLayoutEffect(() => {
		shown();
	}, [shown]);
	return createElement(RouterProvider, { router });
}

export function RoutedApp({ connection, onShown, preload, session, shownRef, ...routing }: RoutedProps): ReactNode {
	const registry = useContext(RegistryContext);
	const sessionRef = useRef(session);
	sessionRef.current = session;
	const [router] = useState(() => sessionRouter({ ...routing, connection, registry, session: () => sessionRef.current }));
	// A load that rejects still renders the router, which loads again and shows its own failure screen instead of throwing past it.
	const [loaded] = useState(() => (preload ? router.load().catch(() => undefined) : undefined));
	useRouteHead(router, shownRef);
	useBackClosesDialog(router);
	if (loaded === undefined) {
		return createElement(RouterProvider, { router });
	}
	return createElement(Suspense, { fallback: null }, createElement(ShownRoutes, { loaded, onShown, router }));
}
