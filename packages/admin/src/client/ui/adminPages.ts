import type { Route } from "effect/ui";
import { framed, leadsTo, type Page, type PageServices, signedIn } from "@shivaedev/client/ui/pages.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { AdminArea, AreaPage, AreaRoutes, ReadyPages } from "#client/ui/adminArea.ts";
import { adminFrame } from "#client/ui/adminFrame.ts";
import type { BesideError } from "#client/ui/errorCard.ts";
import { errorsScreen } from "#client/ui/errorsScreen.ts";
import { sessionsScreen } from "#client/ui/sessionsScreen.ts";

type ReadyClients = { readonly [K in keyof ReadyPages]: ContractClient<ReadyPages[K]["contract"]> };
type RouteValue<TRoutes, K extends keyof TRoutes> =
	TRoutes extends Readonly<Record<string, Route.Any>> ? Extract<Route.Union<TRoutes>["Type"], { readonly _tag: K }> : never;
type OwnScreens<TRoutes> = { readonly [K in Exclude<keyof TRoutes, "Admin" | keyof ReadyPages>]: Page<RouteValue<TRoutes, K>, unknown> } & {
	readonly [K in Extract<keyof TRoutes, keyof ReadyPages>]?: Page<RouteValue<TRoutes, K>, unknown>;
};

interface Options<TScreens> {
	readonly api: ReadyClients;
	readonly besideError?: BesideError;
	// Who may open one follows from the permission that its contract asks for.
	readonly screens: TScreens;
}

type AnyScreens = Readonly<Record<string, Page<unknown, unknown> | undefined>>;

export function adminPages<TPages, TScreens extends OwnScreens<AreaRoutes<TPages>>>(
	area: AdminArea<TPages>,
	options: Options<OwnScreens<AreaRoutes<TPages>> & TScreens>,
): { readonly [K in keyof AreaRoutes<TPages>]: Page<unknown, PageServices<TScreens>> };
export function adminPages({ menu, pages }: Pick<AdminArea<unknown>, "menu" | "pages">, { api, besideError, screens }: Options<AnyScreens>) {
	const Frame = adminFrame({ menu });
	const ErrorsScreen = errorsScreen(api.AdminErrors, besideError);
	const SessionsScreen = sessionsScreen(api.AdminSessions);
	const ready: AnyScreens = { AdminErrors: signedIn(ErrorsScreen), AdminSessions: signedIn((h) => SessionsScreen(h, {})) };
	function inFrame({ path, permission }: AreaPage, tag: string, below: string | null, heading: string) {
		const screen = screens[tag] ?? ready[tag];
		return screen === undefined
			? []
			: [[tag, framed({ ...screen, audience: { permission } }, (h, page) => Frame(h, { props: { below, path, title: heading }, slots: { page } }))]];
	}
	return {
		...Object.fromEntries(
			pages.flatMap((page) => [
				...inFrame(page, page.tag, null, page.title),
				...(page.detail === undefined ? [] : inFrame(page, `${page.tag}Detail`, page.title, page.detail.title)),
			]),
		),
		Admin: leadsTo((session) => menu(session)[0]?.path),
	};
}
