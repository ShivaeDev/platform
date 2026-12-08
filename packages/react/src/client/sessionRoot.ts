import { createRootRouteWithContext, type NotFoundRouteComponent } from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { PermissionGuardOptions } from "#adapters/permissionGuard.ts";
import type { AdminNavigation, ModuleParts, RegisteredAuth, RegisteredSession, ShellQuery } from "#client/module.ts";
import { guardTopLevelRoute, rootGuard, topLevelRoutes } from "#client/sessionGuards.ts";

export interface SessionRouteContext {
	readonly adminPages: readonly AdminNavigation[];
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

export function sessionRoot({ notFound, shell }: SessionRootOptions & { readonly shell?: ShellQuery | undefined } = {}) {
	const root = createRootRouteWithContext<SessionRouteContext>()<unknown>({
		...shellOptions(shell),
		beforeLoad: ({ context, location, matches }) => rootGuard({ context, location, matches }),
		...(notFound === undefined ? {} : { notFoundComponent: notFound }),
	});
	// `addChildren` and a generated route tree both add the top-level routes through `_addFileChildren`.
	const addFileChildren = root._addFileChildren;
	root._addFileChildren = (children) => {
		for (const route of topLevelRoutes(children)) {
			guardTopLevelRoute(route);
		}
		return addFileChildren(children);
	};
	return root;
}
