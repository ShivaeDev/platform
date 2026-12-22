import type { AnyRoute } from "@tanstack/react-router";
import { Predicate } from "effect";
import { type PermissionGuardContext, type PermissionGuardOptions, permissionGuard } from "#adapters/permissionGuard.ts";
import { childrenOf, marketing } from "#client/marketingRoutes.ts";

interface GuardedContext {
	readonly redirects: { readonly signedOut: PermissionGuardOptions["signedOut"] };
	readonly session: PermissionGuardOptions["session"];
}

interface GuardInput {
	readonly context: GuardedContext;
	readonly location: PermissionGuardContext["location"];
	readonly matches: PermissionGuardContext["matches"];
}

function guard({ context, location, matches }: GuardInput): void {
	permissionGuard({ session: context.session, signedOut: context.redirects.signedOut })({
		location,
		matches,
	});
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
		guard(input);
		return Predicate.isFunction(own) ? own(input) : undefined;
	};
}
