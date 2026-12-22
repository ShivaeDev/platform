import { ADMIN_INDEX } from "#matchAdminRoute.ts";
import type { AdminPage, AdminRoute } from "#page.ts";

function overlaps(left: string, right: string): boolean {
	const expected = left.split("/");
	const actual = right.split("/");
	return (
		expected.length === actual.length
		&& expected.every(
			(segment, index) => segment === actual[index] || (segment === "$" && actual[index] !== "") || (actual[index] === "$" && segment !== ""),
		)
	);
}

function repeatedTag(pages: readonly AdminPage[]): string | undefined {
	const tags = pages.flatMap((page) => [...page.contract.requests.keys()]);
	const repeated = tags.find((tag, index) => tags.indexOf(tag) !== index);
	return repeated === undefined ? undefined : `Duplicate admin RPC tag: ${repeated}`;
}

function misplaced(route: AdminRoute): string | undefined {
	const page = route.path.replace(/\/$/u, "");
	// The admin index sends each viewer to the first page they may open, so no page can own it.
	if (!page.startsWith(`${ADMIN_INDEX}/`)) {
		return `Admin page path ${route.path} must be under ${ADMIN_INDEX}/`;
	}
	if (route.detail !== undefined && !route.detail.path.replace(/\/$/u, "").startsWith(`${page}/`)) {
		return `Admin detail path ${route.detail.path} must be under page path ${route.path}`;
	}
	return undefined;
}

function collision(routes: readonly AdminRoute[]): string | undefined {
	const paths = routes
		.flatMap((route) => (route.detail === undefined ? [route.path] : [route.path, route.detail.path]))
		.map((path) => path.replace(/\/$/u, "").replace(/\$[^/]+/gu, "$"));
	for (const [index, path] of paths.entries()) {
		const earlier = paths.slice(0, index).find((candidate) => overlaps(candidate, path));
		if (earlier !== undefined) {
			return earlier === path ? `Duplicate admin path: ${path}` : `Overlapping admin paths: ${earlier} and ${path}`;
		}
	}
	return undefined;
}

// One page cannot replace another: their paths and RPC tags, including generated subscriptions, must not collide.
export function adminPagesProblem(pages: readonly AdminPage[]): string | undefined {
	const routes = pages.map((page) => page.route);
	return repeatedTag(pages) ?? routes.map(misplaced).find((problem) => problem !== undefined) ?? collision(routes);
}
