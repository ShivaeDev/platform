import type { AnyRouter } from "@tanstack/react-router";
import { lastSteps } from "@shivaedev/contract/lastSteps.ts";

export function pagePattern(router: AnyRouter): string {
	return router.state.matches.at(-1)?.fullPath ?? "/";
}

export function whatGoesAlong(router: AnyRouter) {
	return { path: pagePattern(router), steps: lastSteps() };
}
