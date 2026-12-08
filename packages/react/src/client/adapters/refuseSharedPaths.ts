import type { AnyRoute } from "@tanstack/react-router";
import { childrenOf, marketing, pathOf } from "#client/marketingRoutes.ts";

interface Served {
	readonly index: boolean;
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
		if (own === undefined) {
			return servedPaths(childrenOf(route), prefix);
		}
		const parts = own.split("/").filter((part) => part.length > 0);
		const path = `/${[...prefix.split("/"), ...parts].filter((part) => part.length > 0).join("/")}`;
		const key = keyOf(path);
		const below = servedPaths(childrenOf(route), path);
		const folded = below.findIndex((entry) => entry.index && entry.key === key);
		return [{ index: parts.length === 0, key, path }, ...below.filter((_, at) => at !== folded)];
	});
}

// TanStack keeps one of two routes that serve a path under different ids and never matches the other, so such a tree stops the app where it is
// built. TanStack serves a layout and the first index route beneath it as one layout over one page, so that index stands in for the layout.
// The marketing home is left out because homeRoutes already picks between it and the app's own home.
export function refuseSharedPaths(routes: readonly AnyRoute[]): void {
	const served = servedPaths(routes.filter((route) => !(marketing(route) && pathOf(route) === "/")));
	const shared = served.filter((entry, index) => served.findIndex((other) => other.key === entry.key) !== index).map((entry) => entry.path);
	if (shared.length > 0) {
		throw new Error(`Two routes serve ${[...new Set(shared)].join(", ")}; give each path one route.`);
	}
}
