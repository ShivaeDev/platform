import { RegistryContext } from "@effect/atom-react";
import { type AnyRoute, type AnyRouteMatch, type AnyRouter, isNotFound, useMatch, useRouter } from "@tanstack/react-router";
import { Cause, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { createElement, type ReactNode, useContext, useEffect, useState } from "react";
import { rereadFailedQuery } from "@shivaedev/client/adapters/rereadFailedQuery.ts";
import type { FailureChoices } from "@shivaedev/client/failureChoices.ts";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { AppFailure } from "#client/AppFailure.ts";
import type { RouteQuery } from "#client/adapters/queryRoute.ts";
import { forgetCrash } from "#client/crashReports.ts";
import { decide, defaultRetry } from "#client/failureDecision.ts";
import { useFailureLayout } from "#client/useFailureLayout.ts";

function routeOptions(router: AnyRouter, routeId: string): unknown {
	return router.routesById[routeId]?.options;
}

// A route spread from `queryRoute` names the query atom of each match, which the failure screen refreshes on Try again and holds while a
// transient failure lasts, so the query's own live retry runs and its success reruns the loader. The router mounts the screen again
// whenever the match changes, so each failed load reruns once. Any other route's loader simply runs again.
function routeQuery(router: AnyRouter, match: AnyRouteMatch): RouteQuery | undefined {
	const options = routeOptions(router, match.routeId);
	return Predicate.hasProperty(options, "matchQuery") && Predicate.isFunction(options.matchQuery) ? options.matchQuery(match) : undefined;
}

function refreshRouteQuery(router: AnyRouter, match: AnyRouteMatch): void {
	const query = routeQuery(router, match);
	query?.registry.refresh(query.atom);
}

const rerunLoads = new WeakSet<object>();

function useTransientRecovery(error: unknown, match: AnyRouteMatch, loadFailed: boolean): void {
	const router = useRouter<AnyRouter>();
	const held = loadFailed ? routeQuery(router, match) : undefined;
	const failure = held !== undefined && isTransientFailure(error) ? error : undefined;
	const atom = held?.atom;
	const registry = held?.registry;
	useEffect(() => {
		if (failure === undefined || atom === undefined || registry === undefined) {
			return;
		}
		return registry.subscribe(
			atom,
			(result) => {
				if (AsyncResult.isSuccess(result) && !rerunLoads.has(failure)) {
					rerunLoads.add(failure);
					void router.invalidate({ filter: (candidate) => candidate.id === match.id });
				}
			},
			{ immediate: true },
		);
	}, [atom, failure, match.id, registry, router]);
}

function routeFailures(router: AnyRouter, routeId: string): FailureChoices["failures"] {
	const options = routeOptions(router, routeId);
	return Predicate.hasProperty(options, "queryFailures") && Predicate.isObject(options.queryFailures) ? options.queryFailures : undefined;
}

function screenAbove(router: AnyRouter, routeId: string): boolean {
	let route: AnyRoute | undefined = router.routesById[routeId]?.parentRoute;
	while (route !== undefined && !route.options.errorComponent) {
		route = route.parentRoute;
	}
	return route !== undefined;
}

// A loader that failed and a page that threw while rendering show the application's one failure screen. A rejection the app declared reads as the
// route's handler words its refresh notice; anything else is worded as a notice would be. An error thrown
// while rendering goes to the nearest route above that has an error screen of its own.
export function RouteLoadFailure({ error }: { readonly error: unknown }): ReactNode {
	const router = useRouter<AnyRouter>();
	const match = useMatch({ strict: false });
	const loadFailed = match.status === "error" && match.error === error;
	const registry = useContext(RegistryContext);
	const [rereading, setRereading] = useState(false);
	const layoutOf = useFailureLayout();
	useTransientRecovery(error, match, loadFailed);
	if (isNotFound(error) || (!loadFailed && screenAbove(router, match.routeId))) {
		throw error;
	}
	const decision = failureKind(error) === "app" ? decide<never>(error, undefined, { failures: routeFailures(router, match.routeId) }) : undefined;
	async function retry() {
		if (loadFailed || !(await rereadFailedQuery(registry, error))) {
			refreshRouteQuery(router, match);
		}
		forgetCrash(router);
		await router.invalidate({ filter: (candidate) => candidate.id === match.id });
	}
	function readAgain() {
		setRereading(!loadFailed);
		void retry();
	}
	const offered = loadFailed ? defaultRetry(error, readAgain) : readAgain;
	const layout = layoutOf({
		cause: Cause.fail(error),
		heading: match.staticData.title,
		retry: offered,
		retrying: match.isFetching !== false || rereading,
	});
	return createElement(AppFailure, decision?._tag === "notice" ? { ...layout, message: decision.descriptor.message } : layout);
}
