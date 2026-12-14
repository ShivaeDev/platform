import { RegistryContext } from "@effect/atom-react";
import { type AnyRoute, type AnyRouteMatch, type AnyRouter, isNotFound, notFound, useMatch, useRouter } from "@tanstack/react-router";
import { Cause, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { type ComponentType, createContext, createElement, type ReactNode, useContext, useEffect, useState } from "react";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { isForbidden, isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { rereadFailedQuery } from "#adapters/rereadFailedQuery.ts";
import type { RouteQuery } from "#client/adapters/queryRoute.ts";
import { useQueryRetry } from "#client/adapters/useQueryRetry.ts";
import { FailingPage } from "#client/crashReports.ts";
import { decide, defaultRetry } from "#client/failureDecision.ts";
import type { FailureChoices } from "#client/failures.ts";
import { type FailureLayout, FailureMessage } from "#client/QueryView.ts";
import { useFailureWording } from "#client/useFailureWording.ts";

export const LoadFailureContext = createContext<ComponentType<FailureLayout>>(FailureMessage);

function routeOptions(router: AnyRouter, routeId: string): unknown {
	return router.routesById[routeId]?.options;
}

// A route spread from `queryRoute` names the query atom of each match, which the failure screen refreshes on Retry and holds while a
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

function useTransientRecovery(error: unknown, loadFailed: boolean): void {
	const router = useRouter<AnyRouter>();
	const match = useMatch({ strict: false });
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

function routeFailures(router: AnyRouter, routeId: string | undefined): FailureChoices["failures"] {
	const options = routeId === undefined ? undefined : routeOptions(router, routeId);
	return Predicate.hasProperty(options, "queryFailures") && Predicate.isObject(options.queryFailures) ? options.queryFailures : undefined;
}

function screenAbove(router: AnyRouter, routeId: string | undefined): boolean {
	let route: AnyRoute | undefined = routeId === undefined ? undefined : router.routesById[routeId]?.parentRoute;
	while (route !== undefined && !route.options.errorComponent) {
		route = route.parentRoute;
	}
	return route !== undefined;
}

function noField(): undefined {
	return undefined;
}

// A loader that failed and a page that threw while rendering show the application's one failure screen. A rejection the app declared reads as the
// route's handler words its refresh notice; anything else is worded as a notice would be. A refusal answers as a page that does not exist, and an
// error thrown while rendering goes to the nearest route above that has an error screen of its own.
export function RouteLoadFailure({ error }: { readonly error: unknown }): ReactNode {
	const screen = useContext(LoadFailureContext);
	const router = useRouter<AnyRouter>();
	const loadFailed = useMatch({ select: (match) => match.status === "error" && match.error === error, strict: false });
	const routeId = useMatch({ select: (match) => match.routeId, strict: false });
	const retrying = useMatch({ select: (match) => match.isFetching !== false, strict: false });
	const heading = useMatch({ select: (match) => match.staticData.title, strict: false });
	const registry = useContext(RegistryContext);
	const [rereading, setRereading] = useState(false);
	const retry = useQueryRetry(async (match) => {
		if (loadFailed || !(await rereadFailedQuery(registry, error))) {
			refreshRouteQuery(router, match);
		}
	});
	const word = useFailureWording();
	useTransientRecovery(error, loadFailed);
	if (isForbidden(error)) {
		throw notFound();
	}
	if (isNotFound(error) || (!loadFailed && screenAbove(router, routeId))) {
		throw error;
	}
	const decision = failureKind(error) === "app" ? decide<never>(error, undefined, { failures: routeFailures(router, routeId) }, noField) : undefined;
	const message = decision?._tag === "notice" ? decision.descriptor.message : word(Cause.fail(error));
	function readAgain() {
		setRereading(!loadFailed);
		void retry();
	}
	const offered = loadFailed ? defaultRetry(error, readAgain) : readAgain;
	const layout = { error, heading, message, retrying: retrying || rereading };
	return createElement(FailingPage, null, createElement(screen, offered === undefined ? layout : { ...layout, retry: offered }));
}
