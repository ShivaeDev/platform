import { Option } from "effect";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { decide, type Visitor } from "#ui/decide.ts";
import type { Places } from "#ui/Here.ts";
import type { Routes } from "#ui/resolvable.ts";
import type { AnyPages } from "#ui/shownPage.ts";

// What an address of the app is, for whatever draws a link to it.
export function placesOf(routes: Routes, pages: AnyPages, missing: string) {
	function pageAt(href: string) {
		return pages[Option.getOrUndefined(routes.parse(href))?._tag ?? missing];
	}
	function opens(href: string, session: RememberedSession | null) {
		const now: Visitor = session === null ? { _tag: "SignedOut", leaving: false } : { _tag: "SignedIn", checking: false, session };
		const { audience = "anybody", visitors } = pageAt(href) ?? {};
		const decision = decide(session === null && visitors ? visitors.audience : audience, now, href, false);
		// Where a page only leads on, its link is as good as the page it leads to.
		return decision._tag === "Show" || (decision._tag === "Go" && typeof audience === "function");
	}
	function isAt(path: string, href: string) {
		const own = Option.match(routes.parse(href), { onNone: () => href, onSome: routes.printPath });
		return path === own || (typeof pageAt(href)?.audience === "function" && path.startsWith(`${own}/`));
	}
	const places: Places = { isAt, opens };
	return { isForVisitors: (href: string) => pageAt(href)?.audience === "signedOut", places };
}
