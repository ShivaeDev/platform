import { notFound, redirect } from "@tanstack/react-router";
import { Predicate } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { can } from "#can.ts";
import type { QueryRouteRedirect } from "#queryRouteFailure.ts";
import { returnPath } from "#returnPath.ts";
import { type SignInLocation, sessionEnded } from "#signInSearch.ts";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly permission?: Permission;
		readonly signedIn?: boolean;
		readonly signedOut?: true;
	}
}

export interface PermissionGuardOptions {
	readonly session: () => PermissionSession | null | undefined;
	readonly signedOut: (location: SignInLocation) => QueryRouteRedirect;
}

export interface PermissionGuardContext {
	readonly location: SignInLocation & { readonly search?: unknown };
	readonly matches: readonly {
		readonly staticData: { readonly permission?: Permission; readonly signedIn?: boolean; readonly signedOut?: true };
	}[];
}

// The guard runs in shared code with no page origin, so only a path on this app is followed and any absolute URL lands on /.
const NO_ORIGIN = "http://origin.invalid";

// A page only for signed-out visitors has nothing for a session, so the visitor goes on to where they were headed.
function leaveGuestPage(context: PermissionGuardContext): void {
	if (!sessionEnded(context.location.state) && context.matches.some((match) => match.staticData.signedOut === true)) {
		const { search } = context.location;
		const target = Predicate.hasProperty(search, "returnTo") && Predicate.isString(search.returnTo) ? search.returnTo : "/";
		throw redirect({ href: returnPath(target, NO_ORIGIN), replace: true });
	}
}

function notFoundWithoutGrants(current: PermissionSession, required: readonly Permission[]): void {
	if (required.some((permission) => !can(current, permission))) {
		throw notFound();
	}
}

function requiredGrants(matches: PermissionGuardContext["matches"]): readonly Permission[] {
	return matches.flatMap((match) => (match.staticData.permission === undefined ? [] : [match.staticData.permission]));
}

export function signInGuard({ session, signedOut }: PermissionGuardOptions): (context: PermissionGuardContext) => void {
	return (context) => {
		const { matches, location } = context;
		if ((session() ?? undefined) !== undefined) {
			leaveGuestPage(context);
			return;
		}
		if (requiredGrants(matches).length > 0 || matches.some((match) => match.staticData.signedIn === true)) {
			throw signedOut(location);
		}
	};
}

export function permissionGuard(options: PermissionGuardOptions): (context: PermissionGuardContext) => void {
	const signIn = signInGuard(options);
	return (context) => {
		signIn(context);
		const current = options.session() ?? undefined;
		if (current !== undefined) {
			notFoundWithoutGrants(current, requiredGrants(context.matches));
		}
	};
}
