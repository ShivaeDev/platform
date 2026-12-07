import type { AnyRoute } from "@tanstack/react-router";

export function childrenOf(route: AnyRoute): readonly AnyRoute[] {
	return Array.isArray(route.children) ? route.children : [];
}

export function pathOf(route: AnyRoute): string | undefined {
	const path: unknown = "path" in route.options ? route.options.path : undefined;
	return typeof path === "string" ? path : undefined;
}

// A pathless layout route passes its children's paths through, so they claim / as well.
export function claimsHome(routes: readonly AnyRoute[]): boolean {
	return routes.some((route) => ("path" in route.options ? pathOf(route) === "/" : claimsHome(childrenOf(route))));
}

export function marketing(route: AnyRoute): boolean {
	return route.options.staticData?.marketing === true;
}

// TanStack refuses two routes with the id /, and keeps the last route registered at a path, so the signed-out tree drops a module route at / and lists the marketing home after nested routes that also claim it.
export function homeRoutes<TRoute extends AnyRoute, THome extends AnyRoute>(
	routes: readonly TRoute[],
	homeBeside: (others: readonly TRoute[]) => readonly THome[],
	signedIn: boolean,
): readonly (TRoute | THome)[] {
	const publicHome = routes.find((route) => marketing(route) && pathOf(route) === "/");
	const others = routes.filter((route) => route !== publicHome);
	const appHome = homeBeside(others);
	if (publicHome === undefined) {
		return [...others, ...appHome];
	}
	if (signedIn && (appHome.length > 0 || claimsHome(others))) {
		return [...others, ...appHome];
	}
	return [...others.filter((route) => pathOf(route) !== "/"), publicHome];
}
