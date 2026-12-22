import { type ComponentType, createElement, Fragment, type ReactNode } from "react";
import { PermissionBoundary } from "#adapters/permissionBoundary.ts";
import { LoadFailureContext } from "#client/AppFailure.ts";
import { ShellBoundary } from "#client/adapters/ShellBoundary.ts";
import type { AppConnection } from "#client/app.ts";
import type { RegisteredSession } from "#client/module.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { ShellQueryProvider } from "#client/shellQuery.ts";
import { ConnectionProvider } from "#client/useConnectionStatus.ts";
import { useOutsideShell } from "#client/useOutsideShell.ts";

function PassThrough({ children }: { readonly children: ReactNode }): ReactNode {
	return createElement(Fragment, null, children);
}

export interface Shell {
	readonly connection: AppConnection;
	readonly loadFailure: ComponentType<FailureLayout>;
	readonly notices: ComponentType<{ readonly children: ReactNode }> | undefined;
	readonly session: () => RegisteredSession | null | undefined;
	readonly shell: ComponentType<{ readonly children: ReactNode }> | undefined;
}

// The router renders its InnerWrap again whenever the provider above it renders, so the boundary and the shell read the session as it is now. A signed-in viewer reaches a guest-only page only while the auth owner still reports a session the server has ended, so the signed-in shell, with its way to sign out, never wraps one.
export function sessionShell({ connection, loadFailure, notices, session, shell }: Shell) {
	return function SessionShell(props: { readonly children: ReactNode }) {
		const current = session();
		const signedIn = current !== null && current !== undefined;
		const bare = useOutsideShell(signedIn);
		const page = bare
			? props.children
			: createElement(ShellBoundary, null, createElement(ShellQueryProvider, null, createElement(shell ?? PassThrough, null, props.children)));
		const children = createElement(
			LoadFailureContext.Provider,
			{ value: loadFailure },
			createElement(ShellBoundary, null, createElement(notices ?? PassThrough, null, page)),
		);
		return createElement(ConnectionProvider, { client: connection }, createElement(PermissionBoundary, { children, session: current }));
	};
}
