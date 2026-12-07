import type { AnyRoute } from "@tanstack/react-router";
import { childrenOf, pathOf } from "#client/marketingRoutes.ts";
import type { RootRoute } from "#client/module.ts";
import { isSessionRoot } from "#client/sessionRoot.ts";

// The router's type reads the generated tree's own children, so typed links reach file routes as well as module routes.
export type FileRoutes<TTree> = TTree extends { readonly types: { readonly children: infer TChildren } }
	? TChildren extends readonly (infer TRoute)[]
		? TRoute
		: TChildren[keyof TChildren]
	: never;

export function fileRoutesOf<TTree extends AnyRoute>(tree: TTree): { readonly files: readonly FileRoutes<TTree>[]; readonly root: RootRoute } {
	const files: readonly FileRoutes<TTree>[] = Object.values(tree.children ?? {});
	if (!isSessionRoot(tree)) {
		throw new Error("The route tree's root was not made by sessionRoot; export `Route = sessionRoot({ ... })` from routes/__root.tsx.");
	}
	return { files, root: tree };
}

function joined(prefix: string, path: string | undefined): string {
	const full = `${prefix}/${path ?? ""}`.replace(/\/+/gu, "/");
	return full.length > 1 ? full.replace(/\/$/u, "") : full;
}

function servedPaths(routes: readonly AnyRoute[], prefix = ""): readonly string[] {
	return routes.flatMap((route) => {
		const path = joined(prefix, pathOf(route));
		const own = pathOf(route) === undefined ? [] : [path];
		return [...own, ...servedPaths(childrenOf(route), path)];
	});
}

// TanStack keeps one of two routes with the same path and drops the other without a word, so a file route and a module route that both
// serve a path stop the app where it is built.
export function refuseSharedPaths(files: readonly AnyRoute[], modules: readonly AnyRoute[]): void {
	const filePaths = new Set(servedPaths(files));
	const shared = [...new Set(servedPaths(modules).filter((path) => filePaths.has(path)))];
	if (shared.length > 0) {
		throw new Error(`A file route and a module route both serve ${shared.join(", ")}; give each path one route.`);
	}
}
