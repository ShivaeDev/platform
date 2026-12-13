import { createRootRouteWithContext, DefaultGlobalNotFound, type NotFoundRouteComponent } from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { PermissionGuardOptions } from "#adapters/permissionGuard.ts";
import type { ModuleParts, RegisteredAuth, RegisteredSession, ShellQuery } from "#client/module.ts";
import { signInAtRoot } from "#client/sessionGuards.ts";

export interface SessionRouteContext {
	readonly auth: RegisteredAuth;
	readonly modules: readonly ModuleParts[];
	readonly navigate: (path: string) => void;
	// Naming the guard's type here carries its staticData augmentation into every app that reads the root route's type.
	readonly redirects: { readonly signedOut: PermissionGuardOptions["signedOut"] };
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

// A page refused while it is open throws the router's not-found result, which only a route with a not-found component catches; without one it
// would reach the application as a crash.
export function sessionRoot({ notFound = DefaultGlobalNotFound, shell }: SessionRootOptions & { readonly shell?: ShellQuery | undefined } = {}) {
	return createRootRouteWithContext<SessionRouteContext>()<unknown>({
		...shellOptions(shell),
		beforeLoad: ({ context, location, matches }) => signInAtRoot({ context, location, matches }),
		notFoundComponent: notFound,
	});
}
