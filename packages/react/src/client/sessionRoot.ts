import { createRootRouteWithContext, type NotFoundRouteComponent } from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { PermissionGuardOptions } from "#adapters/permissionGuard.ts";
import { NotFoundScreen } from "#client/FailureScreen.ts";
import type { ModuleParts, RegisteredSession, ShellQuery } from "#client/module.ts";

export interface SessionRouteContext {
	readonly modules: readonly ModuleParts[];
	readonly navigate: (path: string) => void;
	// Naming the guard's type here carries its staticData augmentation into every app that reads the root route's type.
	readonly redirects: { readonly invited: PermissionGuardOptions["signedOut"]; readonly signedOut: PermissionGuardOptions["signedOut"] };
	readonly registry: AtomRegistry.AtomRegistry;
	readonly session: () => RegisteredSession | null | undefined;
}

export interface SessionRootOptions {
	readonly notFound?: NotFoundRouteComponent | undefined;
}

function noDeps() {
	return {};
}

function shellOptions(shell: ShellQuery | undefined): object {
	return shell === undefined ? {} : { ...shell, loaderDeps: noDeps };
}

// A page refused while it is open throws the router's not-found result, which only a route with a not-found component catches.
export function sessionRoot({ notFound = NotFoundScreen, shell }: SessionRootOptions & { readonly shell?: ShellQuery | undefined } = {}) {
	return createRootRouteWithContext<SessionRouteContext>()<unknown>({
		...shellOptions(shell),
		notFoundComponent: notFound,
	});
}
