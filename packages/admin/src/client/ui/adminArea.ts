import { Array as Arr, Option, Order, Schema } from "effect";
import { Route } from "effect/ui";
import type { Permission } from "@shivaedev/access/permission.ts";
import { can } from "@shivaedev/client/can.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { ADMIN_INDEX } from "#adminIndex.ts";
import type { DetailBelowPage, ScreenPage } from "#client/screenPage.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { type AdminDetail, type ChecksPermission, permissionOf } from "#page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";

export type AreaPages = Readonly<Record<string, ScreenPage>>;

export interface AreaPage {
	readonly detail?: AdminDetail | undefined;
	readonly path: string;
	readonly permission: Permission;
	readonly search?: Schema.Struct.Fields | undefined;
	readonly tag: string;
	readonly title: string;
}

export interface AdminLink {
	readonly path: string;
	readonly title: string;
}

type Template<TPath extends string> = TPath extends `${infer TBefore}$${infer TAfter}` ? `${TBefore}:${Template<TAfter>}` : TPath;
type Plain<TPath extends string, TSearch extends Schema.Struct.Fields = Record<never, never>> = Route.Route<TPath, Record<never, never>, TSearch>;
type SearchOf<TPage> = TPage extends { readonly search: infer TSearch extends Schema.Struct.Fields } ? TSearch : Record<never, never>;
type Detail<TPath extends string> = Route.Route<
	Template<TPath>,
	Readonly<Record<Route.PathParams<Template<TPath>>, Schema.String>>,
	Record<never, never>
>;

export type AreaRoutes<TPages> = { readonly Admin: Plain<typeof ADMIN_INDEX> } & {
	readonly [K in keyof TPages]: TPages[K] extends { readonly path: infer TPath extends string } ? Plain<TPath, SearchOf<TPages[K]>> : never;
} & {
	readonly [K in keyof TPages as TPages[K] extends { readonly detail: AdminDetail } ? `${K & string}Detail` : never]: TPages[K] extends {
		readonly detail: { readonly path: infer TPath extends string };
	}
		? Detail<TPath>
		: never;
};

export interface AdminArea<TPages> {
	readonly contracts: { readonly [K in keyof TPages]: TPages[K] extends { readonly contract: infer TContract } ? TContract : never };
	readonly menu: (session: PermissionSession | null) => readonly AdminLink[];
	readonly pages: readonly AreaPage[];
	readonly routes: AreaRoutes<TPages>;
}

const READY = {
	AdminErrors: ErrorsPage,
	AdminJobs: JobsPage,
	AdminOverview: OverviewPage,
	AdminSessions: SessionsPage,
	AdminUsers: UsersPage,
};
export type ReadyPages = typeof READY;

// The menu starts with the overview and the people, goes on with the app's own pages, and ends with what keeps the app running.
const FIRST: readonly string[] = [OverviewPage.path, UsersPage.path];
const LAST: readonly string[] = [ErrorsPage.path, JobsPage.path, SessionsPage.path];

function placeInMenu({ path }: AreaPage) {
	return FIRST.includes(path) ? FIRST.indexOf(path) : FIRST.length + 1 + LAST.indexOf(path);
}

const inMenu = Order.combine(
	Order.mapInput(Order.Number, placeInMenu),
	Order.mapInput(Order.String, ({ path }: AreaPage) => path),
);

function detailRoute(path: string) {
	const template = path.replaceAll("$", ":");
	const names = template.split("/").flatMap((part) => (part.startsWith(":") ? [part.slice(1)] : []));
	return Route.make(template, { params: Object.fromEntries(names.map((name) => [name, Schema.String])) });
}

type Checked<TPages extends AreaPages> = { readonly [K in keyof TPages]: ChecksPermission<TPages[K]["contract"]> & DetailBelowPage<TPages[K]> };

// Names the admin pages of an app, each by the tag of its route. It knows no screen, so any module can link to them.
export function adminArea<const TOwn extends AreaPages>(own: Checked<TOwn> & TOwn): AdminArea<Omit<ReadyPages, keyof TOwn> & TOwn>;
export function adminArea(own: AreaPages): AdminArea<AreaPages> {
	const entries = Object.entries<ScreenPage>({ ...READY, ...own });
	const pages = Arr.sort(
		entries.map(([tag, { contract, ...page }]) => ({ ...page, permission: Option.getOrThrow(permissionOf(contract)), tag })),
		inMenu,
	);
	const details = pages.flatMap(({ detail, tag }) => (detail === undefined ? [] : [[`${tag}Detail`, detailRoute(detail.path)]]));
	return {
		contracts: Object.fromEntries(entries.map(([tag, { contract }]) => [tag, contract])),
		menu: (session) => pages.filter(({ permission }) => can(session, permission)).map(({ path, title }) => ({ path, title })),
		pages,
		routes: {
			...Object.fromEntries(pages.map(({ path, search, tag }) => [tag, Route.make(path, { search })])),
			...Object.fromEntries(details),
			Admin: Route.make(ADMIN_INDEX),
		},
	};
}
