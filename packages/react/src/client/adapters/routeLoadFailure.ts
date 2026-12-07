import { type AnyRouteMatch, type AnyRouter, useMatch, useRouter } from "@tanstack/react-router";
import { Cause, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { type ComponentType, createContext, createElement, type ReactNode, useContext, useEffect } from "react";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { readsAgain, transientRejections } from "@shivaedev/contract/transientRejections.ts";
import { isForbidden } from "@shivaedev/errors/taxonomy.ts";
import { useQueryRetry } from "#adapters/useQueryRetry.ts";
import type { RouteQuery } from "#client/adapters/queryRoute.ts";
import { decide, defaultRetry } from "#client/failureDecision.ts";
import type { FailureChoices } from "#client/failures.ts";
import { type FailureLayout, FailureMessage } from "#client/QueryView.ts";
import { useFailureWording } from "#client/useFailureWording.ts";
import { PermissionContext } from "#PermissionContext.ts";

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

function transientFailure(error: unknown, transient: readonly string[]): object | undefined {
	return Predicate.isObject(error) && readsAgain(error, transient) ? error : undefined;
}

function useTransientRecovery(error: unknown, loadFailed: boolean): readonly string[] {
	const router = useRouter<AnyRouter>();
	const match = useMatch({ strict: false });
	const held = loadFailed ? routeQuery(router, match) : undefined;
	const transient = held === undefined ? [] : transientRejections(held.atom);
	const failure = held === undefined ? undefined : transientFailure(error, transient);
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
	return transient;
}

function routeFailures(router: AnyRouter, routeId: string | undefined): FailureChoices["failures"] {
	const options = routeId === undefined ? undefined : routeOptions(router, routeId);
	return Predicate.hasProperty(options, "queryFailures") && Predicate.isObject(options.queryFailures) ? options.queryFailures : undefined;
}

function routeRetries(router: AnyRouter, routeId: string | undefined, error: unknown): boolean {
	const options = routeId === undefined ? undefined : routeOptions(router, routeId);
	const tag = Predicate.hasProperty(error, "_tag") && Predicate.isString(error._tag) ? error._tag : undefined;
	return tag !== undefined && Predicate.hasProperty(options, "queryRetry") && Array.isArray(options.queryRetry) && options.queryRetry.includes(tag);
}

function noField(): undefined {
	return undefined;
}

// A loader that failed shows the application's one failure screen. A rejection the app declared reads as the route's handler words its
// refresh notice; anything else is worded as a notice would be. A refusal shows the forbidden screen, and an error thrown while rendering
// reaches the application.
export function RouteLoadFailure({ error }: { readonly error: unknown }): ReactNode {
	const permission = useContext(PermissionContext);
	const screen = useContext(LoadFailureContext);
	const router = useRouter<AnyRouter>();
	const loadFailed = useMatch({ select: (match) => match.status === "error" && match.error === error, strict: false });
	const routeId = useMatch({ select: (match) => match.routeId, strict: false });
	const retrying = useMatch({ select: (match) => match.isFetching !== false, strict: false });
	const heading = useMatch({ select: (match) => match.staticData.title, strict: false });
	const retry = useQueryRetry((match) => refreshRouteQuery(router, match));
	const word = useFailureWording();
	const transient = useTransientRecovery(error, loadFailed);
	if (isForbidden(error)) {
		return permission?.fallback;
	}
	if (!loadFailed) {
		throw error;
	}
	const decision = failureKind(error) === "app" ? decide<never>(error, undefined, { failures: routeFailures(router, routeId) }, noField) : undefined;
	const message = decision?._tag === "notice" ? decision.descriptor.message : word(Cause.fail(error));
	function readAgain() {
		void retry();
	}
	const offered = routeRetries(router, routeId, error) ? readAgain : defaultRetry(error, readAgain, transient);
	const layout = { error, heading, message, retrying };
	return createElement(screen, offered === undefined ? layout : { ...layout, retry: offered });
}
