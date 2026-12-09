import { createRoute, Outlet } from "@tanstack/react-router";
import { type ComponentType, createElement, type ReactNode } from "react";
import type { RootRoute } from "#client/module.ts";

// Every module's admin pages sit under this one pathless route, so the app's admin shell stays mounted while the viewer moves between pages.
export function adminLayoutRoute(root: RootRoute, shell: ComponentType<{ readonly children: ReactNode }> | undefined) {
	return createRoute({
		component: () => (shell === undefined ? createElement(Outlet) : createElement(shell, null, createElement(Outlet))),
		getParentRoute: () => root,
		id: "_admin",
	});
}
