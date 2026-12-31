import { Predicate } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { AppPage } from "@shivaedev/client/ui/page.ts";
import { leadsTo, type Page } from "@shivaedev/client/ui/pages.ts";
import { ADMIN_INDEX } from "#adminIndex.ts";
import { adminArea } from "#client/ui/adminArea.ts";
import type { BesideError } from "#client/ui/errorCard.ts";
import { type AdminClients, type AdminOptions, readyPages } from "#client/ui/readyPages.ts";

type Brought = "AdminPage" | keyof ReturnType<typeof readyPages>;

type Nameless<TPage> = TPage extends { readonly path: `${string}:${string}` }
	? false
	: TPage extends { readonly title?: infer TTitle }
		? [TTitle] extends [undefined]
			? true
			: false
		: false;

type Refused<K, TPage> = K extends Brought
	? `rename ${K}: the admin area brings a page of that name`
	: TPage extends { readonly path: `${typeof ADMIN_INDEX}/${string}`; readonly who?: infer TWho }
		? TWho extends Permission | undefined
			? Nameless<TPage> extends true
				? `${K & string} stands in the admin menu by its title: write it as text, such as title: "Statistics"`
				: never
			: `${K & string} is an admin page: say which permission opens it, such as who: ReadStatistics`
		: never;

type RefusedIn<TPages> = { readonly [K in keyof TPages]: Refused<K, TPages[K]> }[keyof TPages];

type Asks<TPages> = [RefusedIn<TPages>] extends [never] ? TPages : RefusedIn<TPages>;

// `besideError` is shown inside each error on the Errors page, for a page that knows more about it. What it needs of the app, its page needs too.
type AnyPage = Page<never, unknown> & { readonly besideError?: BesideError; readonly path: string };

function arePages(own: unknown): own is Readonly<Record<string, AnyPage>> {
	return Predicate.isReadonlyObject(own) && Object.values(own).every(Predicate.hasProperty("path"));
}

// Gives an app the admin pages that every app has, and puts all under /admin into one frame with one menu.
export function withAdmin<const TPages extends Readonly<Record<string, object>>>(
	api: AdminClients,
	pages: Asks<TPages>,
	options?: AdminOptions,
): TPages & Readonly<Record<Brought, AppPage<string, unknown, Record<never, never>, Permission>>>;
export function withAdmin(api: AdminClients, own: unknown, options: AdminOptions = {}): unknown {
	const theirs = arePages(own) ? own : {};
	const besides = Object.values(theirs).flatMap(({ besideError }) => besideError ?? []);
	const ready: Readonly<Record<string, AnyPage>> = readyPages(api, besides, options);
	const named = Object.entries({ ...ready, ...theirs });
	const placed = new Map(named.map(([, each]) => [each.path, each]));
	const pages = named.map(([tag, each]) => [tag, tag in ready ? (placed.get(each.path) ?? each) : each] as const);
	const { framed, menu } = adminArea(new Set(pages.map(([, each]) => each)));
	const inArea = new Map(pages.map(([, each]) => [each, framed(each)]));
	return {
		...Object.fromEntries(pages.map(([tag, each]) => [tag, inArea.get(each)])),
		AdminPage: { ...leadsTo((session) => menu(session)[0]?.path), path: ADMIN_INDEX },
	};
}
