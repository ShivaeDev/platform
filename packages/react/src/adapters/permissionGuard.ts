import { notFound, redirect } from "@tanstack/react-router";
import { Predicate } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import { forbidden } from "@shivaedev/access/refusal.ts";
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
	readonly hidden?: boolean;
	readonly origin?: () => string;
	readonly session: () => PermissionSession | null | undefined;
	readonly signedOut: (location: SignInLocation) => QueryRouteRedirect;
}

export interface PermissionGuardContext {
	readonly location: SignInLocation & { readonly search?: unknown };
	readonly matches: readonly {
		readonly staticData: { readonly permission?: Permission; readonly signedIn?: boolean; readonly signedOut?: true };
	}[];
}

// A page only for signed-out visitors has nothing for a session, so the visitor goes on to where they were headed.
function leaveGuestPage(context: PermissionGuardContext, origin: () => string): void {
	if (!sessionEnded(context.location.state) && context.matches.some((match) => match.staticData.signedOut === true)) {
		const { search } = context.location;
		const target = Predicate.hasProperty(search, "returnTo") && Predicate.isString(search.returnTo) ? search.returnTo : "/";
		throw redirect({ href: returnPath(target, origin()), replace: true });
	}
}

function requireGrants(current: PermissionSession, required: readonly Permission[], hidden: boolean): void {
	for (const permission of required) {
		if (!can(current, permission)) {
			throw hidden ? notFound() : forbidden(permission);
		}
	}
}

function noOrigin(): string {
	return "http://origin.invalid";
}

export function permissionGuard({
	session,
	signedOut,
	hidden = false,
	origin = noOrigin,
}: PermissionGuardOptions): (context: PermissionGuardContext) => void {
	return (context) => {
		const { matches, location } = context;
		const current = session() ?? undefined;
		if (current !== undefined) {
			leaveGuestPage(context, origin);
		}
		const required = matches.flatMap((match) => (match.staticData.permission === undefined ? [] : [match.staticData.permission]));
		if (required.length === 0 && !matches.some((match) => match.staticData.signedIn === true)) {
			return;
		}
		if (current === undefined) {
			throw signedOut(location);
		}
		requireGrants(current, required, hidden);
	};
}
