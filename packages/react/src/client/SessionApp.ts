import { RegistryContext } from "@effect/atom-react";
import type { RouterHistory } from "@tanstack/react-router";
import { createElement, type ReactNode, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { signingOut } from "@shivaedev/client/signInSearch.ts";
import { RoutedApp, type RoutedProps } from "#client/adapters/RoutedApp.ts";
import { SignedOutRoutes, startSentPage, startSignedOut } from "#client/adapters/SignedOutRoutes.ts";
import { useBrowserErrors } from "#client/adapters/useBrowserErrors.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import { builtPageRouter } from "#client/builtPageRouter.ts";
import type { RegisteredAuth, RegisteredSession } from "#client/module.ts";
import { returnTarget } from "#client/returnTarget.ts";
import { SessionBoundary } from "#client/sessionBoundary.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import { signedOutRouter } from "#client/signedOutRouter.ts";
import { AuthContext } from "#client/useAuth.ts";
import { useSentPage } from "#client/useSentPage.ts";
import { useSessionCheck } from "#client/useSessionCheck.ts";

export interface SessionAppProps extends SessionRouting {
	readonly app: ClientApp;
	readonly auth: RegisteredAuth;
	readonly checking?: ReactNode;
	readonly history?: RouterHistory | undefined;
	readonly session: AuthSession<RegisteredSession | null, unknown>;
}

function landing(history: RouterHistory | undefined): boolean {
	const location = history?.location ?? window.location;
	const state: object | null | undefined = history === undefined ? window.history.state : history.location.state;
	return signingOut(state) && location.pathname !== "/";
}

function land(history: RouterHistory | undefined): void {
	if (history === undefined) {
		window.history.replaceState(window.history.state, "", "/");
	} else {
		history.replace("/", history.location.state);
	}
}

interface SignedOutProps extends Omit<RoutedProps, "connection" | "onShown" | "preload" | "session"> {
	readonly app: ClientApp;
	readonly checking: ReactNode;
	readonly pending: boolean;
	readonly sent: boolean;
}

function SignedOutRouter({ app, checking, pending, sent, shownRef, ...routing }: SignedOutProps): ReactNode {
	const registry = useContext(RegistryContext);
	const [start] = useState(() =>
		sent && pending
			? startSentPage((pathname) => builtPageRouter(app, routing, registry, pathname), routing.history)
			: startSignedOut(signedOutRouter(app, routing, registry), pending),
	);
	return createElement(SignedOutRoutes, { checking, pending, shownRef, start });
}

// A sign-out or account deletion lands the visitor on the home page; a home that needs a session sends them on to sign-in with nothing to return to.
// The session's router may still be mounted while this renders, so the move waits for the commit that removes it, and the signed-out router reads the home page's location from its start.
function SignedOutApp(props: SignedOutProps): ReactNode {
	const [moving, setMoving] = useState(() => !props.pending && landing(props.history));
	useLayoutEffect(() => {
		if (moving) {
			land(props.history);
			setMoving(false);
		}
	}, [moving, props.history]);
	return moving ? null : createElement(SignedOutRouter, props);
}

export function SessionApp({
	app,
	auth,
	checking = null,
	history,
	home,
	loadFailure,
	notFound,
	notices,
	queryFailure,
	queryLoading,
	session: check,
	shell,
}: SessionAppProps): ReactNode {
	useBrowserErrors();
	const routing = { home, loadFailure, notFound, notices, queryFailure, queryLoading, shell };
	// Signing in and out changes the router, and the next page is still one that the person went to.
	const shownRef = useRef<string>(undefined);
	const redirectTo = returnTarget(history);
	const { answered, waiting } = useSessionCheck(check, checking, loadFailure, redirectTo !== undefined);
	const { kept, release, sent, session } = useSentPage(answered, redirectTo);
	const pending = session === undefined;
	const signedOutPending = pending || kept;
	const signedOut = useMemo(
		() =>
			createElement(SignedOutApp, {
				app,
				checking: waiting,
				history,
				home,
				loadFailure,
				notFound,
				notices,
				pending: signedOutPending,
				queryFailure,
				queryLoading,
				sent,
				shell,
				shownRef,
			}),
		[app, waiting, history, home, loadFailure, notFound, notices, queryFailure, queryLoading, sent, signedOutPending, shell],
	);
	function children(connection: AppConnection): ReactNode {
		return createElement(RoutedApp, { ...routing, connection, history, onShown: release, preload: kept, session, shownRef });
	}
	const boundary = createElement(SessionBoundary, {
		children,
		connect: app.connect,
		end: check.end,
		keepSignedOut: kept,
		navigate: history === undefined ? undefined : (href) => history.replace(href),
		pending,
		recheck: check.refresh,
		redirectTo,
		session: session ?? undefined,
		signedOut,
		signOut: auth.signOut,
		warm: app.warm,
	});
	return createElement(AuthContext.Provider, { value: auth }, boundary);
}
