import { useAtomMount } from "@effect/atom-react";
import { type AnyRouter, useRouter } from "@tanstack/react-router";
import * as Atom from "effect/reactivity/Atom";
import { type ComponentType, createElement, Fragment, type ReactNode, Suspense } from "react";
import { PermissionBoundary } from "#adapters/permissionBoundary.ts";
import { LoadFailureContext } from "#client/AppFailure.ts";
import { ShellBoundary } from "#client/adapters/ShellBoundary.ts";
import type { AppConnection } from "#client/app.ts";
import type { RegisteredSession } from "#client/module.ts";
import { type QueryLook, QueryLookContext } from "#client/QueryLookContext.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { ShellQueryProvider } from "#client/shellQuery.ts";
import { ConnectionProvider } from "#client/useConnectionStatus.ts";
import { useOutsideShell } from "#client/useOutsideShell.ts";

function PassThrough({ children }: { readonly children: ReactNode }): ReactNode {
	return createElement(Fragment, null, children);
}

const UNWATCHED: Atom.Atom<unknown> = Atom.make(undefined);

interface Shell {
	readonly children: ReactNode;
	readonly connection: AppConnection;
	readonly loadFailure: ComponentType<FailureLayout>;
	readonly notices: ComponentType<{ readonly children: ReactNode }> | undefined;
	readonly queryLook: QueryLook;
	readonly session: () => RegisteredSession | null | undefined;
	readonly shell: ComponentType<{ readonly children: ReactNode }> | undefined;
}

// The router renders its InnerWrap again whenever the provider above it renders, so the boundary and the shell read the session as it is now. A signed-in viewer reaches a guest-only page only while the auth owner still reports a session the server has ended, so the signed-in shell, with its way to sign out, never wraps one.
export function SessionShell({ children: matches, connection, loadFailure, notices, queryLook, session, shell }: Shell) {
	const current = session();
	// The build renders without a document, where the router leaves out the boundary its browser tree puts around the matches, and hydration matches boundaries by position.
	const page = useRouter<AnyRouter>().isServer ? createElement(Suspense, { fallback: null }, matches) : matches;
	// A visitor of a signed-out page gets no connection for this alone; the watch starts on the connection of the session.
	useAtomMount(current === null ? UNWATCHED : connection.hostPage);
	const signedIn = current !== null && current !== undefined;
	const bare = useOutsideShell(signedIn);
	const shelled = bare
		? page
		: createElement(ShellBoundary, null, createElement(ShellQueryProvider, null, createElement(shell ?? PassThrough, null, page)));
	const children = createElement(
		LoadFailureContext.Provider,
		{ value: loadFailure },
		createElement(
			QueryLookContext.Provider,
			{ value: queryLook },
			createElement(ShellBoundary, null, createElement(notices ?? PassThrough, null, shelled)),
		),
	);
	return createElement(ConnectionProvider, { client: connection }, createElement(PermissionBoundary, { children, session: current }));
}
