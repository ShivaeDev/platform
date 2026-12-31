import type { Page } from "#ui/pages.ts";
import type { AnyPages } from "#ui/shownPage.ts";

interface Routes {
	readonly routes: Readonly<Record<string, { readonly path: string }>>;
}

type Named = readonly [tag: string, page: Page<unknown>];

function isForVisitors({ audience }: Page<unknown>) {
	return audience === "anybody" || audience === "signedOut";
}

function readersOf(group: readonly Named[]) {
	const different = [...new Map(group.map((entry) => [entry[1], entry])).values()];
	return { people: different.filter(([, page]) => !isForVisitors(page)), visitors: different.filter(([, page]) => isForVisitors(page)) };
}

// Two addresses with parameters at the same places are one: which page opens would depend on the order they are listed in.
function byAddress(routes: Routes, pages: AnyPages) {
	return [...Map.groupBy(Object.entries(pages), ([tag]) => (routes.routes[tag]?.path ?? tag).replaceAll(/:[^/]+/gu, ":"))];
}

export function sameAddress(routes: Routes, pages: AnyPages): string | undefined {
	for (const [path, group] of byAddress(routes, pages)) {
		for (const [first, second] of Object.values(readersOf(group))) {
			if (first !== undefined && second !== undefined) {
				return `${first[0]} and ${second[0]} are both at ${path} for the same readers. Give one of them another address, or let one be for visitors and the other for whoever is signed in.`;
			}
		}
	}
	return undefined;
}

function shared(group: readonly Named[]): readonly Named[] {
	const { people, visitors } = readersOf(group);
	const [own] = people;
	const [open] = visitors;
	if (own === undefined || open === undefined) {
		return group;
	}
	const both: Page<unknown> = { ...own[1], tag: own[0], visitors: { ...open[1], audience: "anybody", tag: open[0] } };
	return group.map(([tag]) => [tag, both]);
}

// Puts each page at its address, whatever the order they come in. Two may share one when visitors get the one and people the other.
export function atAddresses(routes: Routes, pages: AnyPages): AnyPages {
	return Object.fromEntries(byAddress(routes, pages).flatMap(([, group]) => shared(group)));
}
