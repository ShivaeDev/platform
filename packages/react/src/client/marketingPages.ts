import { type AnyRouter, trimPathRight } from "@tanstack/react-router";

export interface InvitationPage {
	readonly head: (() => unknown) | undefined;
	readonly path: string;
}

export interface MarketingPages {
	readonly invitations: readonly InvitationPage[];
	readonly paths: readonly string[];
	readonly refusals: readonly string[];
}

interface RouteFacts {
	readonly fullPath: string;
	readonly isRoot: boolean;
	readonly options: {
		readonly beforeLoad?: unknown;
		readonly head?: () => unknown;
		readonly loader?: unknown;
		readonly staticData?: {
			readonly invitation?: boolean;
			readonly marketing?: boolean;
			readonly permission?: unknown;
			readonly signedIn?: boolean;
		};
	};
	readonly parentRoute?: RouteFacts | undefined;
}

function ancestors(route: RouteFacts): readonly RouteFacts[] {
	return route.parentRoute === undefined || route.isRoot ? [] : [route.parentRoute, ...ancestors(route.parentRoute)];
}

// A marketing page is rendered at build time with no session, no request and no server, so anything that needs one is refused by name. The router itself refuses a marketing route that declares signedIn or a permission.
function refusalsOf(route: RouteFacts): readonly string[] {
	const path = route.fullPath;
	const guarded = ancestors(route).some((each) => each.options.staticData?.signedIn === true || each.options.staticData?.permission !== undefined);
	return [
		...(/[$*]/u.test(path) ? [`the marketing route ${path} has a path parameter; a marketing page has one fixed path`] : []),
		...(route.options.loader === undefined ? [] : [`the marketing route ${path} has a loader; a marketing page reads no data`]),
		...(route.options.beforeLoad === undefined ? [] : [`the marketing route ${path} has a beforeLoad; a marketing page runs no guard`]),
		...(guarded
			? [`the marketing route ${path} sits under a route that requires a signed-in viewer or a permission; a marketing page is public`]
			: []),
	];
}

export function marketingPages(router: AnyRouter): MarketingPages {
	const all: readonly RouteFacts[] = Object.values(router.routesById);
	const routes = all.filter((route) => route.options.staticData?.marketing === true);
	return {
		invitations: all
			.filter((route) => route.options.staticData?.invitation === true)
			.map((route) => ({ head: route.options.head, path: trimPathRight(route.fullPath) })),
		paths: [...new Set(routes.map((route) => trimPathRight(route.fullPath)))].sort((left, right) => left.localeCompare(right)),
		refusals: routes.flatMap(refusalsOf),
	};
}
