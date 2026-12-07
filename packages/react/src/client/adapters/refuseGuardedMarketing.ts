import type { AnyRoute } from "@tanstack/react-router";
import { childrenOf, pathOf } from "#client/marketingRoutes.ts";

// TanStack builds its router synchronously, so a route tree that cannot be served stops the app where it is built.
export function refuseGuardedMarketing(routes: readonly AnyRoute[]): void {
	for (const route of routes) {
		const data = route.options.staticData;
		if (data?.marketing === true && (data.signedIn !== undefined || data.permission !== undefined)) {
			throw new Error(
				`The marketing route ${pathOf(route) ?? ("id" in route.options ? route.options.id : "without a path")} also declares signedIn or permission; a marketing route is public in both session states.`,
			);
		}
		refuseGuardedMarketing(childrenOf(route));
	}
}
