import { RegistryContext } from "@effect/atom-react";
import type { RouterHistory } from "@tanstack/react-router";
import type { Layer } from "effect";
import { createElement, type ReactNode, useContext, useLayoutEffect, useRef, useState } from "react";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { SignedOutRoutes, startSignedOut } from "#client/adapters/SignedOutRoutes.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import type { RegisteredAuth, RegisteredSession } from "#client/module.ts";
import { SessionBoundary, type SessionBoundaryProps } from "#client/sessionBoundary.ts";
import { type SessionRouting, SIGN_IN, sessionRouter } from "#client/sessionRouter.ts";
import { signedOutRouter } from "#client/signedOutRouter.ts";
import { RouterProvider } from "#RouterProvider.ts";
import { signingOut } from "#signInSearch.ts";

export type SessionAppProps = SessionRouting & {
	readonly app: ClientApp;
	readonly auth: RegisteredAuth;
	readonly checking?: ReactNode;
	readonly history?: RouterHistory | undefined;
	readonly persist?: Layer.Layer<QueryStorageProvider> | undefined;
	readonly recheck: SessionBoundaryProps<unknown, unknown>["recheck"];
	readonly session: RegisteredSession | null | undefined;
};

type RoutedProps = SessionRouting & {
	readonly auth: RegisteredAuth;
	readonly connection: AppConnection;
	readonly history: RouterHistory | undefined;
	readonly session: RegisteredSession | null | undefined;
};

function RoutedApp({ connection, session, ...routing }: RoutedProps): ReactNode {
	const registry = useContext(RegistryContext);
	const sessionRef = useRef(session);
	sessionRef.current = session;
	const [router] = useState(() => sessionRouter({ ...routing, connection, registry, session: () => sessionRef.current }));
	return createElement(RouterProvider, { router });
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

type SignedOutProps = SessionRouting & {
	readonly app: ClientApp;
	readonly auth: RegisteredAuth;
	readonly checking: ReactNode;
	readonly history: RouterHistory | undefined;
	readonly pending: boolean;
};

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

// A visitor who signed in at the sign-in route continues to the location sign-in was asked to return to.
function returnTarget(history: RouterHistory | undefined, signIn: string): string | undefined {
	const location = history?.location ?? window.location;
	return location.pathname === signIn ? (new URLSearchParams(location.search).get("returnTo") ?? "/") : undefined;
}

export function SessionApp({ app, checking = null, history, persist, recheck, session, ...routing }: SessionAppProps): ReactNode {
	function children(connection: AppConnection): ReactNode {
		return createElement(RoutedApp, { ...routing, connection, history, session });
	}
	const pending = session === undefined;
	return createElement(SessionBoundary<RegisteredSession, AppConnection>, {
		children,
		connect: app.connect,
		identify,
		navigate: history === undefined ? undefined : (href) => history.replace(href),
		pending,
		persist,
		recheck,
		redirectTo: returnTarget(history, routing.signIn ?? SIGN_IN),
		session: session ?? undefined,
		signedOut: createElement(SignedOutApp, { ...routing, app, checking, history, pending }),
		signOut: routing.auth.signOut,
		warm: app.warm,
	});
}
