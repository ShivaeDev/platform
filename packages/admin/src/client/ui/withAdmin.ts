import { Record as Rec } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { AppPage } from "@shivaedev/client/ui/page.ts";
import { leadsTo, type Page } from "@shivaedev/client/ui/pages.ts";
import { ADMIN_INDEX } from "#adminIndex.ts";
import { adminArea } from "#client/ui/adminArea.ts";
import { readyPages } from "#client/ui/readyPages.ts";

type Ready = ReturnType<typeof readyPages>;
type NeedsAdmin = { [K in keyof Ready]: Ready[K] extends Page<never, infer R> ? R : never }[keyof Ready];

type AnyPage = Page<never, unknown> & { readonly path: string };

function shapeOf({ path }: AnyPage) {
	return path.replaceAll(/:[^/]+/gu, ":");
}

// `pnpm generate` writes this around the pages of an app whose accounts have roles. It adds the ready admin pages, a page of the app at
// the address of a ready one takes its place under both names, and all under /admin stand in one frame with one menu.
export function withAdmin<const TPages extends Readonly<Record<string, object>>>(
	pages: TPages,
): Readonly<Record<Exclude<"AdminPage" | keyof Ready, keyof TPages>, AppPage<string, unknown, Record<never, never>, Permission, NeedsAdmin>>> &
	TPages;
export function withAdmin(written: Readonly<Record<string, AnyPage>>): unknown {
	const at = new Map(Object.values(written).map((page) => [shapeOf(page), page]));
	const ready: Readonly<Record<string, AnyPage>> = readyPages();
	const pages = { ...Rec.map(ready, (page) => at.get(shapeOf(page)) ?? page), ...written };
	const each = [...new Set(Object.values(pages))];
	const { framed, menu } = adminArea(each);
	const inFrame = new Map(each.map((page) => [page, framed(page)]));
	return {
		...Rec.map(pages, (page) => inFrame.get(page)),
		AdminPage: { ...leadsTo((session) => menu(session)[0]?.path), path: ADMIN_INDEX },
	};
}
