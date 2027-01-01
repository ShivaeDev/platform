import { installedPage } from "#hostOrigin.ts";
import type { Visitor } from "#ui/decide.ts";
import type { AnyPages } from "#ui/shownPage.ts";

function forVisitors(tag: string) {
	return `${tag} of visitors`;
}

// Where visitors and people have a page each at one address, this says which of the two somebody gets.
export function pagesFor(named: AnyPages, takesOver: boolean) {
	const pages: AnyPages = {
		...named,
		...Object.fromEntries(Object.entries(named).flatMap(([tag, { visitors }]) => (visitors ? [[forVisitors(tag), visitors]] : []))),
	};
	function visitorsHave(tag: string) {
		const visitors = forVisitors(tag);
		return visitors in pages && !installedPage() ? visitors : undefined;
	}
	return {
		// Only what is finished and does nothing by itself: a page behind a mailed link would do its work twice.
		meanwhile: (tag: string) => visitorsHave(tag) ?? (pages[tag]?.prerendered === true ? tag : undefined),
		pageAt: (tag: string, now: Visitor) => {
			const isVisitor = now._tag === "SignedOut" || (now._tag === "Unknown" && takesOver);
			const as = (isVisitor ? visitorsHave(tag) : undefined) ?? tag;
			return { as, audience: pages[as]?.audience ?? "anybody" };
		},
		pages,
	};
}
