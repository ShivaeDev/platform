import type { AnyRouter } from "@tanstack/react-router";
import { lastSteps } from "@shivaedev/contract/lastSteps.ts";

export function pagePattern(router: AnyRouter): string {
	return router.state.matches.at(-1)?.fullPath ?? "/";
}

export function whatGoesAlong(router: AnyRouter) {
	const path = pagePattern(router);
	const steps = lastSteps();
	return { path, steps: steps.at(-1) === path ? steps.slice(0, -1) : steps };
}
