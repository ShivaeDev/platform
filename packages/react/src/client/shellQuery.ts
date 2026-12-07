import { type AnyRouteMatch, type AnyRouter, type RegisteredRouter, rootRouteId, useRouter, useRouterState } from "@tanstack/react-router";
import { Predicate } from "effect";
import { createContext, createElement, type ReactNode, useContext } from "react";
import type { FailureChoices } from "#client/failures.ts";
import type { ShellQuery } from "#client/module.ts";
import { type LoadedQueryState, useLoadedQueryState } from "#client/useLoaderQuery.ts";

declare const shellType: unique symbol;

// The router's type names the one module query its signed-in root loads, so `useShellQuery` returns that query's state.
export interface ShellBrand<TShell> {
	readonly [shellType]?: TShell;
}

type RegisteredShell = RegisteredRouter extends ShellBrand<infer TShell> ? TShell : unknown;

export type ShellState<TShell> = TShell extends { readonly useQuery: (...args: never) => infer TState } ? TState : LoadedQueryState<unknown, unknown>;

const ShellQueryContext = createContext<LoadedQueryState<unknown, unknown> | undefined>(undefined);

export function useShellQuery(): ShellState<RegisteredShell> | undefined;
export function useShellQuery(): unknown {
	return useContext(ShellQueryContext);
}

function isShellQuery(options: unknown): options is ShellQuery {
	return Predicate.hasProperty(options, "matchQuery") && Predicate.isFunction(options.matchQuery) && Predicate.hasProperty(options, "queryFailures");
}

function ShellData({ children, match, shell }: { readonly children: ReactNode; readonly match: AnyRouteMatch; readonly shell: ShellQuery }) {
	const failures: FailureChoices["failures"] = shell.queryFailures;
	const state = useLoadedQueryState(shell.matchQuery(match).atom, match.loaderData, { failures, keepPreviousData: undefined });
	return createElement(ShellQueryContext.Provider, { value: state }, children);
}

// The root keeps its loaded data while it loads again, so the page under the shell stays mounted through every later navigation.
export function ShellQueryProvider({ children }: { readonly children: ReactNode }): ReactNode {
	const router = useRouter<AnyRouter>();
	const match = useRouterState({ router, select: (state) => state.matches.find((candidate) => candidate.routeId === rootRouteId) });
	const options = router.routesById[rootRouteId]?.options;
	if (match === undefined || match.status !== "success" || !isShellQuery(options)) {
		return children;
	}
	return createElement(ShellData, { children, match, shell: options });
}
