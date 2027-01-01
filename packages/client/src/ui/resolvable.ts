import { Option, Result } from "effect";
import type { Route } from "effect/ui";

export type Routes = Route.Union<Record<string, Route.Any>>;

// An old address with something in it that its page cannot read, such as the comma after a link in a mail, is an address without a page.
// The redirect that makes the new one throws there, and would take the whole app along.
export function resolvable(routes: Routes): Routes {
	function resolve(address: string): ReturnType<Routes["resolve"]> {
		const found = Result.try(() => {
			const resolved = routes.resolve(address);
			Option.map(resolved, ({ redirected, route }) => redirected && routes.print(route));
			return resolved;
		});
		return Result.getOrElse(found, () => {
			const path = address.split(/[#?]/u, 1)[0]?.slice(1);
			const route = { _tag: routes.catchAll ?? "", params: { "*": path }, search: {} };
			return Option.some({ invalid: [], notFound: true, redirected: false, route });
		});
	}
	// A route of the server, such as a file, is the browser's to open. The page for a missing address would take the click.
	function parse(address: string) {
		return address.startsWith("/api/") ? Option.none() : Option.map(resolve(address), ({ route }) => route);
	}
	return Object.create(routes, {
		parse: { value: parse },
		resolve: { value: resolve },
	});
}
