import type { AnyRoute } from "@tanstack/react-router";
import { Predicate } from "effect";
import { type PermissionGuardContext, type PermissionGuardOptions, permissionGuard, signInGuard } from "#adapters/permissionGuard.ts";
import { matchAdminPage } from "#client/matchAdminPage.ts";
import type { AdminNavigation } from "#client/module.ts";

interface GuardedContext {
	readonly adminPages: readonly AdminNavigation[];
	readonly redirects: { readonly signedOut: PermissionGuardOptions["signedOut"] };
	readonly session: PermissionGuardOptions["session"];
}

interface GuardInput {
	readonly context: GuardedContext;
	readonly location: PermissionGuardContext["location"] & { readonly pathname: string };
	readonly matches: PermissionGuardContext["matches"];
}

// Pages are matched against the location, not the matched route, so a literal or dispatcher route under a page's path still needs the page's permission.
function adminPagePermission(pages: readonly AdminNavigation[], pathname: string) {
	const page = matchAdminPage(pages, pathname);
	return page === undefined ? [] : [{ staticData: { permission: page.route.permission } }];
}

function guard(guardFor: typeof permissionGuard, { context, location, matches }: GuardInput): void {
	guardFor({ session: context.session, signedOut: context.redirects.signedOut })({
		location,
		matches: [...matches, ...adminPagePermission(context.adminPages, location.pathname)],
	});
}

function marketing(staticData: unknown): boolean {
	return Predicate.hasProperty(staticData, "marketing") && staticData.marketing === true;
}

// A refusal thrown from the root would skip the root's loader and leave the shell without its data, so the root only redirects and each top-level
// route throws the refusal.
export function signInAtRoot(input: GuardInput): void {
	guard(signInGuard, input);
}

export function guardTopLevelRoute(route: AnyRoute): void {
	const options: { beforeLoad?: unknown; staticData?: unknown } = route.options;
	if (marketing(options.staticData)) {
		return;
	}
	const own = options.beforeLoad;
	options.beforeLoad = (input: GuardInput) => {
		guard(permissionGuard, input);
		return Predicate.isFunction(own) ? own(input) : undefined;
	};
}
