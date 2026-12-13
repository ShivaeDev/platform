import { type AnyRoute, type AnyRouter, type ErrorComponentProps, type ErrorRouteComponent, isNotFound } from "@tanstack/react-router";
import { createElement } from "react";
import { FailingPage, forgetCrash } from "#client/crashReports.ts";
import { childrenOf } from "#client/marketingRoutes.ts";

// Once a route's own error screen has rendered a not-found result, the router marks the result as that route's, and no not-found screen above takes
// it. Thrown on before the screen renders, it reaches the nearest one. The assigned properties keep a lazy screen's `preload`.
function wrapped(router: AnyRouter, own: ErrorRouteComponent): ErrorRouteComponent {
	return Object.assign(({ error, reset, ...props }: ErrorComponentProps) => {
		if (isNotFound(error)) {
			throw error;
		}
		function resetCrash() {
			forgetCrash(router);
			reset();
		}
		return createElement(FailingPage, null, createElement(own, { ...props, error, reset: resetCrash }));
	}, own);
}

export function wrapErrorScreens(router: AnyRouter, route: AnyRoute): void {
	const options: { errorComponent?: ErrorRouteComponent | false | null | undefined } = route.options;
	if (options.errorComponent) {
		options.errorComponent = wrapped(router, options.errorComponent);
	}
	for (const child of childrenOf(route)) {
		wrapErrorScreens(router, child);
	}
}
