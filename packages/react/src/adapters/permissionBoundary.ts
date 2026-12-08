import { type AnyRouter, notFound, useRouter } from "@tanstack/react-router";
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

function refused(): never {
	throw notFound();
}

function grantKey(session: PermissionSession | null | undefined) {
	return (session?.user.permissions ?? [])
		.map((grant) => `${grant.name}:${grant.strength}`)
		.sort()
		.join(",");
}

// Route guards read the session when a navigation loads, so a session refreshed in place reruns them here.
function useGuardRerun(session: PermissionSession | null | undefined) {
	const router: AnyRouter | undefined = useRouter({ warn: false });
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
	useGuardRerun(session);
	return createElement(PermissionContext.Provider, { value: { refused, session } }, children);
}
