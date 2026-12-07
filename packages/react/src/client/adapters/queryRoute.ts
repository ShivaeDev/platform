import { type AnyRouteMatch, type AnyRouter, type LoaderFnContext, useMatch } from "@tanstack/react-router";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { loadQuery } from "#adapters/loadQuery.ts";
import { useQueryRetry } from "#adapters/useQueryRetry.ts";
import type { FailureChoices, HandleAppRejections, RouteFailuresOption, Unhandled } from "#client/failures.ts";
import type { NoticeDescriptor } from "#client/notices.ts";
import { splitRouteFailures } from "#client/splitRouteFailures.ts";
import { type LoadedQueryState, useLoadedQueryState } from "#client/useLoaderQuery.ts";
import { type QueryRouteRedirects, queryRouteFailure } from "#queryRouteFailure.ts";

interface QueryRouteInput<TParams, TSearch, TContext> {
	readonly context: TContext;
	readonly params: TParams;
	readonly search: TSearch;
}

interface QueryRouteContext {
	readonly redirects?: QueryRouteRedirects;
	readonly registry: AtomRegistry.AtomRegistry;
}

export interface RouteQuery {
	readonly atom: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
	readonly registry: AtomRegistry.AtomRegistry;
}

export type QueryRouteOptions<E> = { readonly redirects?: QueryRouteRedirects } & RouteFailuresOption<E>;

// Options are required while the query can fail with a rejection the app declared, so the route names what it shows, and the handlers
// it hands on are typed as checked, which its erased options cannot show.
export type QueryRouteArguments<E> = [Unhandled<E>] extends [never] ? [options?: QueryRouteOptions<E>] : [options: QueryRouteOptions<E>];

type RouteFailures<E> = HandleAppRejections<Unhandled<E>, E, void, NoticeDescriptor>;

function checkedFailures<E>(failures: FailureChoices["failures"]): RouteFailures<E>;
function checkedFailures(failures: unknown): unknown {
	return failures ?? {};
}

interface RouteRow<A, E> {
	readonly loaded: A;
	readonly query: Atom.Atom<AsyncResult.AsyncResult<A, E>>;
	readonly queryFailures: RouteFailures<E>;
}

export type LoadedRow<TQuery> = TQuery extends Atom.Atom<AsyncResult.AsyncResult<infer A, infer E>> ? RouteRow<A, E> : never;

function useLoadedQuery<TParams, TSearch, A, E, TContext>(
	query: (route: QueryRouteInput<TParams, TSearch, TContext>) => Atom.Atom<AsyncResult.AsyncResult<A, E>>,
): { readonly loaded: A; readonly query: Atom.Atom<AsyncResult.AsyncResult<A, E>> } {
	const match = useMatch<AnyRouter, undefined, false>({ strict: false });
	const { context, params, loaderDeps }: { context: TContext; params: TParams; loaderDeps: TSearch } = match;
	const loaded: A = match.loaderData;
	return { loaded, query: query({ context, params, search: loaderDeps }) };
}

function matchQuery<TParams, TSearch, A, E, TContext extends QueryRouteContext>(
	query: (route: QueryRouteInput<TParams, TSearch, TContext>) => Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	match: AnyRouteMatch,
): RouteQuery {
	const { context, params, loaderDeps }: { context: TContext; params: TParams; loaderDeps: TSearch } = match;
	return { atom: query({ context, params, search: loaderDeps }), registry: context.registry };
}

export function queryRoute<TParams extends object, TSearch extends object, A, E, TContext extends QueryRouteContext = QueryRouteContext>(
	query: (route: QueryRouteInput<TParams, TSearch, TContext>) => Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	...[options]: NoInfer<QueryRouteArguments<E>>
) {
	const { failures, retried } = splitRouteFailures(options?.failures);
	const queryFailures = checkedFailures<E>(failures);
	return {
		loader: async (
			context: Pick<LoaderFnContext, "abortController" | "location"> & {
				readonly context: TContext;
				readonly deps: TSearch;
				readonly params: TParams;
			},
		): Promise<A> => {
			try {
				return await loadQuery(context.context.registry, query({ context: context.context, params: context.params, search: context.deps }), context);
			} catch (error) {
				throw queryRouteFailure(error, context.location, { ...context.context.redirects, ...options?.redirects });
			}
		},
		loaderDeps: ({ search }: { readonly search: TSearch }) => search,
		// Spread into the route's options, so the router's default failure screen can word this route's rejections and rerun its own query.
		matchQuery: (match: AnyRouteMatch) => matchQuery(query, match),
		queryFailures,
		queryRetry: retried,
		useLoaded: (): RouteRow<A, E> => ({ ...useLoadedQuery(query), queryFailures }),
		useQuery: (queryOptions: { readonly keepPreviousData?: boolean } = {}): LoadedQueryState<A, E> => {
			const { loaded, query: atom } = useLoadedQuery(query);
			return useLoadedQueryState(atom, loaded, { failures: queryFailures, keepPreviousData: queryOptions.keepPreviousData });
		},
		useRetry: () =>
			useQueryRetry((match) => {
				const { atom, registry } = matchQuery(query, match);
				registry.refresh(atom);
			}),
	};
}
