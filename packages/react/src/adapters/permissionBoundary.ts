import { type AnyRouteMatch, type AnyRouter, notFound, rootRouteId, useRouter } from "@tanstack/react-router";
import { createElement, type ReactNode, useContext, useEffect, useRef } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { can } from "#can.ts";
import { PermissionContext } from "#PermissionContext.ts";

export interface PermissionBoundaryProps {
	readonly children: ReactNode;
	readonly session: PermissionSession | null | undefined;
}

export function useCan(): (permission: Permission) => boolean {
	const context = useContext(PermissionContext);
	return (permission) => can(context?.session, permission);
}

function ownsNotFound(router: AnyRouter, { routeId }: AnyRouteMatch): boolean {
	return routeId !== rootRouteId && router.routesById[routeId]?.options.notFoundComponent !== undefined;
}

// The router hands a not-found result that crosses a route's own error component to that route, which then has no not-found screen for it, and
// no route above takes it. Naming the root keeps the refusal on the root's screen unless a matched route has a screen of its own.
function refuse(router: AnyRouter | undefined): never {
	const matches: readonly AnyRouteMatch[] = router?.state.matches ?? [];
	throw notFound(router === undefined || matches.some((match) => ownsNotFound(router, match)) ? {} : { routeId: rootRouteId });
}

function grantKey(session: PermissionSession | null | undefined) {
	return (session?.user.permissions ?? [])
		.map((grant) => `${grant.name}:${grant.strength}`)
		.sort()
		.join(",");
}

// Route guards read the session when a navigation loads, so a session refreshed in place reruns them here.
function useGuardRerun(router: AnyRouter | undefined, session: PermissionSession | null | undefined) {
	const grants = grantKey(session);
	const guardedRef = useRef(grants);
	useEffect(() => {
		if (guardedRef.current !== grants) {
			guardedRef.current = grants;
			void router?.invalidate();
		}
	}, [router, grants]);
}

export function PermissionBoundary({ children, session }: PermissionBoundaryProps): ReactNode {
	const router: AnyRouter | undefined = useRouter({ warn: false });
	useGuardRerun(router, session);
	return createElement(PermissionContext.Provider, { value: { refused: () => refuse(router), session } }, children);
}
