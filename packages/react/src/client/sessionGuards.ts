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

const GUARDED = Symbol.for("@shivaedev/react/sessionGuards/guarded");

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

function pageGuarded(matches: GuardInput["matches"]): boolean {
	const page = matches[1]?.staticData;
	return Predicate.hasProperty(page, GUARDED) || marketing(page);
}

// A refusal thrown from the root would skip the root's loader and leave the shell without its data, so each top-level route throws it, and the root
// refuses only under a top-level route that was added without its guard.
export function rootGuard(input: GuardInput): void {
	guard(pageGuarded(input.matches) ? signInGuard : permissionGuard, input);
}

export function guardTopLevelRoute(route: unknown): void {
	if (!(Predicate.hasProperty(route, "options") && Predicate.isObject(route.options))) {
		return;
	}
	const options: { beforeLoad?: unknown; staticData?: unknown } = route.options;
	if (marketing(options.staticData)) {
		return;
	}
	const own = options.beforeLoad;
	options.staticData = { ...(Predicate.isObject(options.staticData) ? options.staticData : {}), [GUARDED]: true };
	options.beforeLoad = (input: GuardInput) => {
		guard(permissionGuard, input);
		return Predicate.isFunction(own) ? own(input) : undefined;
	};
}

export function topLevelRoutes(children: unknown): readonly unknown[] {
	if (Array.isArray(children)) {
		return children;
	}
	return Predicate.isObject(children) ? Object.values(children) : [];
}
