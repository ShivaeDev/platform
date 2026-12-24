import type { AnyRoute, AnyRouteMatch } from "@tanstack/react-router";
import { Predicate } from "effect";
import { type PermissionGuardContext, type PermissionGuardOptions, permissionGuard } from "#adapters/permissionGuard.ts";
import { childrenOf, marketing } from "#client/marketingRoutes.ts";
import type { SessionRouteContext } from "#client/sessionRoot.ts";

interface GuardedContext {
	readonly redirects: SessionRouteContext["redirects"];
	readonly session: PermissionGuardOptions["session"];
}

interface GuardInput {
	readonly context: GuardedContext;
	readonly location: PermissionGuardContext["location"];
	readonly matches: readonly Pick<AnyRouteMatch, "staticData">[];
}

// A refusal thrown from the root would skip the root's loader and leave the shell without its data, so each top-level route throws it.
// A prerendered marketing page runs no guard, so the first routes under it that are not marketing pages throw it instead.
export function guardBranch(route: AnyRoute): void {
	if (marketing(route)) {
		for (const child of childrenOf(route)) {
			guardBranch(child);
		}
		return;
	}
	const options: { beforeLoad?: unknown } = route.options;
	const own = options.beforeLoad;
	options.beforeLoad = (input: GuardInput) => {
		const { context, location, matches } = input;
		const { invited, signedOut } = context.redirects;
		const invitation = matches.some(({ staticData }) => staticData.invitation === true);
		permissionGuard({ location, matches, session: context.session, signedOut: invitation ? invited : signedOut });
		return Predicate.isFunction(own) ? own(input) : undefined;
	};
}
