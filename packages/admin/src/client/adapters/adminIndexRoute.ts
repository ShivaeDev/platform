import { createRoute, notFound, redirect } from "@tanstack/react-router";
import { can } from "@shivaedev/react/can.ts";
import type { RootRoute } from "@shivaedev/react/client/module.ts";
import { ADMIN_INDEX } from "#matchAdminRoute.ts";
import type { AdminRoute } from "#page.ts";

// The index sends each viewer on to the first page they may open, or to not-found. It throws both, because the type of a returned redirect names the application's router, which contains this route.
export function adminIndexRoute(root: RootRoute, routes: readonly AdminRoute[]) {
	return createRoute({
		beforeLoad: ({ context }) => {
			const first = routes.find((route) => can(context.session(), route.permission));
			if (first === undefined) {
				throw notFound();
			}
			throw redirect({ href: first.path, replace: true });
		},
		getParentRoute: () => root,
		path: ADMIN_INDEX,
		staticData: { signedIn: true },
	});
}
