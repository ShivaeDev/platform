import { type AnyRouter, notFound, useRouter } from "@tanstack/react-router";
import { createElement, type ReactNode, useContext, useEffect, useRef } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import { can } from "@shivaedev/client/can.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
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

// Grants may come in any order.
function personKey(session: PermissionSession | null | undefined) {
	const { permissions = [], ...person } = session?.user ?? {};
	return JSON.stringify([person, permissions.map((grant) => `${grant.name}:${grant.strength}`).toSorted()]);
}

// Guards and pages read the session when a navigation loads, so one refreshed in place with new rights or a new name loads them again.
function useSessionReload(session: PermissionSession | null | undefined) {
	const router: AnyRouter | undefined = useRouter({ warn: false });
	const person = personKey(session);
	const loadedRef = useRef(person);
	useEffect(() => {
		if (loadedRef.current !== person) {
			loadedRef.current = person;
			void router?.invalidate();
		}
	}, [router, person]);
}

export function PermissionBoundary({ children, session }: PermissionBoundaryProps): ReactNode {
	useSessionReload(session);
	return createElement(PermissionContext.Provider, { value: { refused, session } }, children);
}
