import { createRootRouteWithContext, type NotFoundRouteComponent } from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type PermissionGuardOptions, permissionGuard } from "#adapters/permissionGuard.ts";
import { matchAdminPage } from "#client/matchAdminPage.ts";
import type { AdminNavigation, ModuleParts, RegisteredAuth, RegisteredSession } from "#client/module.ts";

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

// Pages are matched against the location, not the matched route, so a literal or dispatcher route under a page's path still needs the page's permission.
function adminPagePermission(pages: readonly AdminNavigation[], pathname: string) {
	const page = matchAdminPage(pages, pathname);
	return page === undefined ? [] : [{ staticData: { permission: page.route.permission } }];
}

export interface SessionRootOptions {
	readonly hidden?: boolean | undefined;
	readonly notFound?: NotFoundRouteComponent | undefined;
}

interface RootModules {
	readonly modules?: readonly ModuleParts[] | undefined;
	readonly signedIn?: boolean | undefined;
}

function noDeps() {
	return {};
}

function shellOptions({ modules = [], signedIn = false }: RootModules): object {
	const shell = signedIn ? modules.find((part) => part.shell !== undefined)?.shell : undefined;
	return shell === undefined ? {} : { ...shell, loaderDeps: noDeps };
}

function pageOrigin(): string {
	return window.location.origin;
}

export function sessionRoot({ hidden = false, notFound, ...modules }: SessionRootOptions & RootModules = {}) {
	return createRootRouteWithContext<SessionRouteContext>()<unknown>({
		...shellOptions(modules),
		beforeLoad: ({ context, location, matches }) =>
			permissionGuard({ hidden, origin: pageOrigin, session: context.session, signedOut: context.redirects.signedOut })({
				location,
				matches: [...matches, ...adminPagePermission(context.adminPages, location.pathname)],
			}),
		...(notFound === undefined ? {} : { notFoundComponent: notFound }),
	});
}
