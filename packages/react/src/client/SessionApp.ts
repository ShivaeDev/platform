import { RegistryContext } from "@effect/atom-react";
import type { RouterHistory } from "@tanstack/react-router";
import type { Layer } from "effect";
import { createElement, type ReactNode, useContext, useLayoutEffect, useMemo, useState } from "react";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { RoutedApp, type RoutedProps } from "#client/adapters/RoutedApp.ts";
import { SignedOutRoutes, startSignedOut } from "#client/adapters/SignedOutRoutes.ts";
import { useBrowserErrors } from "#client/adapters/useBrowserErrors.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import type { AuthSession } from "#client/authSession.ts";
import type { RegisteredAuth, RegisteredSession } from "#client/module.ts";
import { returnTarget } from "#client/returnTarget.ts";
import { SessionBoundary } from "#client/sessionBoundary.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import { signedOutRouter } from "#client/signedOutRouter.ts";
import { useSentPage } from "#client/useSentPage.ts";
import { useSessionCheck } from "#client/useSessionCheck.ts";
import { signingOut } from "#signInSearch.ts";

export interface SessionAppProps extends SessionRouting {
	readonly app: ClientApp;
	readonly auth: RegisteredAuth;
	readonly checking?: ReactNode;
	readonly history?: RouterHistory | undefined;
	readonly persist?: Layer.Layer<QueryStorageProvider> | undefined;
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
}

function SignedOutRouter({ app, checking, pending, ...routing }: SignedOutProps): ReactNode {
	const registry = useContext(RegistryContext);
	const [start] = useState(() => startSignedOut(signedOutRouter(app, routing, registry), pending));
	return createElement(SignedOutRoutes, { checking, pending, start });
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

function identify(session: RegisteredSession): string {
	return session.user.id;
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
	persist,
	queryFailure,
	queryLoading,
	session: check,
	shell,
}: SessionAppProps): ReactNode {
	useBrowserErrors();
	const routing = { auth, home, loadFailure, notFound, notices, queryFailure, queryLoading, shell };
	const redirectTo = returnTarget(history);
	const { answered, waiting } = useSessionCheck(check, checking, loadFailure, redirectTo !== undefined);
	const { kept, release, session } = useSentPage(answered, redirectTo);
	const pending = session === undefined;
	const signedOutPending = pending || kept;
	const signedOut = useMemo(
		() =>
			createElement(SignedOutApp, {
				app,
				auth,
				checking: waiting,
				history,
				home,
				loadFailure,
				notFound,
				notices,
				pending: signedOutPending,
				queryFailure,
				queryLoading,
				shell,
			}),
		[app, auth, waiting, history, home, loadFailure, notFound, notices, queryFailure, queryLoading, signedOutPending, shell],
	);
	function children(connection: AppConnection): ReactNode {
		return createElement(RoutedApp, { ...routing, connection, history, onShown: release, preload: kept, session });
	}
	return createElement(SessionBoundary<RegisteredSession, AppConnection>, {
		children,
		connect: app.connect,
		identify,
		keepSignedOut: kept,
		navigate: history === undefined ? undefined : (href) => history.replace(href),
		pending,
		persist,
		recheck: check.refresh,
		redirectTo,
		session: session ?? undefined,
		signedOut,
		signOut: auth.signOut,
		warm: app.warm,
	});
}
