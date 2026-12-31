import { Array as Arr, Order } from "effect";
import { can } from "@shivaedev/client/can.ts";
import type { Page } from "@shivaedev/client/ui/pages.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { ADMIN_INDEX } from "#adminIndex.ts";
import { adminFrame } from "#client/ui/adminFrame.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";

type Placed = Pick<Page<never>, "around" | "audience" | "title"> & { readonly path: string };

// The menu starts with the overview and the people, goes on with the app's own pages, and ends with what keeps the app running.
const FIRST: readonly string[] = [OverviewPage.path, UsersPage.path];
const LAST: readonly string[] = [ErrorsPage.path, JobsPage.path, SessionsPage.path];

function placeInMenu({ path }: Placed) {
	return FIRST.includes(path) ? FIRST.indexOf(path) : FIRST.length + 1 + LAST.indexOf(path);
}

const inMenu = Order.combine(
	Order.mapInput(Order.Number, placeInMenu),
	Order.mapInput(Order.String, ({ path, title = path }: Placed) => title),
);

function isOfRow({ path }: Placed) {
	return /[:*]/u.test(path);
}

function isAdmin({ path }: Placed) {
	return path.startsWith(`${ADMIN_INDEX}/`);
}

// One frame with one menu for everything under /admin.
export function adminArea(pages: readonly Placed[]) {
	const listed = Arr.sort(
		pages.filter((each) => isAdmin(each) && !isOfRow(each)),
		inMenu,
	);
	function menu(session: PermissionSession | null) {
		return listed.flatMap(({ audience, path, title = path }) =>
			typeof audience === "object" && can(session, audience.permission) ? [{ path, title }] : [],
		);
	}
	const Frame = adminFrame({ menu });
	function framed<TPage extends Placed>(page: TPage): TPage {
		if (!isAdmin(page)) {
			return page;
		}
		const above = isOfRow(page) ? listed.find(({ path }) => path === page.path.split(/\/[:*]/u)[0]) : undefined;
		return {
			...page,
			around: (h, shown, _, title) =>
				Frame(h, { props: { below: above?.title ?? null, path: above?.path ?? page.path, title }, slots: { page: shown } }),
		};
	}
	return { framed, menu };
}
