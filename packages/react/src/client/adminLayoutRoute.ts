import { createRoute, Outlet } from "@tanstack/react-router";
import { type ComponentType, createElement, type ReactNode } from "react";
import { useCan } from "#adapters/permissionBoundary.ts";
import type { AdminNavigation, RootRoute } from "#client/module.ts";

export interface AdminShellProps {
	readonly children: ReactNode;
	readonly pages: readonly AdminNavigation[];
}

interface AdminLayoutProps {
	readonly pages: readonly AdminNavigation[];
	readonly shell: ComponentType<AdminShellProps>;
}

function AdminLayout({ pages, shell }: AdminLayoutProps) {
	const can = useCan();
	const children = createElement(Outlet);
	return createElement(shell, { children, pages: pages.filter((page) => can(page.route.permission)) });
}

// Every module's admin pages sit under this one pathless route, so the app's admin shell stays mounted while the viewer moves between pages.
export function adminLayoutRoute(root: RootRoute, pages: readonly AdminNavigation[], shell: ComponentType<AdminShellProps> | undefined) {
	return createRoute({
		component: () => (shell === undefined ? createElement(Outlet) : createElement(AdminLayout, { pages, shell })),
		getParentRoute: () => root,
		id: "_admin",
	});
}
