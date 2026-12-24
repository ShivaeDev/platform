import { type AnyRouter, trimPathRight } from "@tanstack/react-router";
import { invitedPage } from "#client/invitedPage.ts";

export interface InvitationPage {
	readonly head: (() => unknown) | undefined;
	readonly path: string;
	readonly rendered: boolean;
}

export interface BuiltPages {
	readonly invitations: readonly InvitationPage[];
	readonly marketing: readonly string[];
	readonly refusals: readonly string[];
	readonly signedOut: readonly string[];
}

interface RouteFacts {
	readonly children?: unknown;
	readonly fullPath: string;
	readonly isRoot: boolean;
	readonly options: {
		readonly beforeLoad?: unknown;
		readonly head?: () => unknown;
		readonly loader?: unknown;
		readonly path?: string;
		readonly staticData?: {
			readonly invitation?: boolean;
			readonly marketing?: boolean;
			readonly permission?: unknown;
			readonly signedIn?: boolean;
			readonly signedOut?: boolean;
		};
	};
	readonly parentRoute?: RouteFacts | undefined;
}

function ancestors(route: RouteFacts): readonly RouteFacts[] {
	return route.parentRoute === undefined || route.isRoot ? [] : [route.parentRoute, ...ancestors(route.parentRoute)];
}

function guarded(routes: readonly RouteFacts[]): boolean {
	return routes.some(({ options: { staticData } }) => staticData?.signedIn === true || staticData?.permission !== undefined);
}

function hasParameter(path: string): boolean {
	return /[$*]/u.test(path);
}

// A marketing page is rendered at build time with no session, no request and no server, so anything that needs one is refused by name. The router itself refuses a marketing route that declares signedIn or a permission.
function refusalsOf(route: RouteFacts): readonly string[] {
	const path = route.fullPath;
	return [
		...(hasParameter(path) ? [`the marketing route ${path} has a path parameter; a marketing page has one fixed path`] : []),
		...(route.options.loader === undefined ? [] : [`the marketing route ${path} has a loader; a marketing page reads no data`]),
		...(route.options.beforeLoad === undefined ? [] : [`the marketing route ${path} has a beforeLoad; a marketing page runs no guard`]),
		...(guarded(ancestors(route))
			? [`the marketing route ${path} sits under a route that requires a signed-in viewer or a permission; a marketing page is public`]
			: []),
	];
}

// A page only for visitors that needs a code from its address or an answer from the server is left to the app, which opens it as before.
function signedOutPage(route: RouteFacts): boolean {
	const line = [route, ...ancestors(route)];
	return (
		route.options.path !== undefined
		&& route.children === undefined
		&& line.some(({ options }) => options.staticData?.signedOut === true)
		&& line.every(({ options }) => options.loader === undefined)
		&& !hasParameter(route.fullPath)
	);
}

function pathsOf(routes: readonly RouteFacts[]): readonly string[] {
	return [...new Set(routes.map((route) => trimPathRight(route.fullPath)))].sort((left, right) => left.localeCompare(right));
}

export function builtPages(router: AnyRouter): BuiltPages {
	const all: readonly RouteFacts[] = Object.values(router.routesById);
	const marketing = all.filter((route) => route.options.staticData?.marketing === true);
	const signedOut = pathsOf(all.filter(signedOutPage));
	const welcomed = signedOut.includes(invitedPage(router));
	return {
		invitations: all
			.filter((route) => route.options.staticData?.invitation === true)
			.map((route) => ({
				head: route.options.head,
				path: trimPathRight(route.fullPath),
				rendered: welcomed && guarded([route, ...ancestors(route)]),
			})),
		marketing: pathsOf(marketing),
		refusals: marketing.flatMap(refusalsOf),
		signedOut,
	};
}
