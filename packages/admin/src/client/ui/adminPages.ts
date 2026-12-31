import { framed, leadsTo, type Page, type PageServices } from "@shivaedev/client/ui/pages.ts";
import type { AdminArea, AreaPage, AreaRoutes } from "#client/ui/adminArea.ts";
import { adminFrame } from "#client/ui/adminFrame.ts";
import { type OwnScreens, type ReadyOptions, readyScreens } from "#client/ui/readyScreens.ts";

interface Options<TScreens> extends ReadyOptions {
	// Who may open one follows from the permission that its contract asks for.
	readonly screens: TScreens;
}

type AnyScreens = Readonly<Record<string, Page<unknown, unknown> | undefined>>;

export function adminPages<TPages, TScreens extends OwnScreens<AreaRoutes<TPages>>>(
	area: AdminArea<TPages>,
	options: Options<OwnScreens<AreaRoutes<TPages>> & TScreens>,
): { readonly [K in keyof AreaRoutes<TPages>]: Page<unknown, PageServices<TScreens>> };
export function adminPages(
	{ menu, pages }: Pick<AdminArea<unknown>, "menu" | "pages">,
	{ api, besideError, roleNames, screens }: Options<AnyScreens>,
) {
	const Frame = adminFrame({ menu });
	const drawn = { ...readyScreens({ api, besideError, roleNames }), ...screens };
	function inFrame({ path, permission }: AreaPage, tag: string, below: string | null, heading: string) {
		const screen = drawn[tag];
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
