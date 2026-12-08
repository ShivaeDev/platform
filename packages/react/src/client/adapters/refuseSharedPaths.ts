import type { AnyRoute } from "@tanstack/react-router";
import { childrenOf, marketing, pathOf } from "#client/marketingRoutes.ts";

interface Served {
	readonly key: string;
	readonly path: string;
}

// A parameter's name does not change which locations a segment matches, so /notes/$id and /notes/{$noteId} serve the same path.
function keyOf(path: string): string {
	return path.replace(/\/(?:\$\w+|\{\$\w+\})(?=\/|$)/gu, "/$param");
}

function servedPaths(routes: readonly AnyRoute[], prefix = ""): readonly Served[] {
	return routes.flatMap((route) => {
		const own = pathOf(route);
		const path =
			own === undefined
				? prefix
				: `/${`${prefix}/${own}`
						.split("/")
						.filter((part) => part.length > 0)
						.join("/")}`;
		return [...(own === undefined ? [] : [{ key: keyOf(path), path }]), ...servedPaths(childrenOf(route), path)];
	});
}

// TanStack keeps one of two routes that serve a path under different ids and never matches the other, so such a tree stops the app where it is
// built. The marketing home is left out because homeRoutes already picks between it and the app's own home.
export function refuseSharedPaths(routes: readonly AnyRoute[]): void {
	const served = servedPaths(routes.filter((route) => !(marketing(route) && pathOf(route) === "/")));
	const shared = served.filter((entry, index) => served.findIndex((other) => other.key === entry.key) !== index).map((entry) => entry.path);
	if (shared.length > 0) {
		throw new Error(`Two routes serve ${[...new Set(shared)].join(", ")}; give each path one route.`);
	}
}
