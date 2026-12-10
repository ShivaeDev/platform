import { Effect } from "effect";
import { ADMIN_INDEX } from "#matchAdminRoute.ts";
import type { AdminRoute } from "#page.ts";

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

const validateRoutePaths = Effect.fnUntraced(function* (route: AdminRoute) {
	const page = route.path.replace(/\/$/u, "");
	// The admin index sends each viewer to the first page they may open, so no page can own it.
	if (!page.startsWith(`${ADMIN_INDEX}/`)) {
		yield* Effect.die(new Error(`Admin page path ${route.path} must be under ${ADMIN_INDEX}/`));
	}
	const detail = route.detail?.path.replace(/\/$/u, "");
	if (detail !== undefined && !detail.startsWith(`${page}/`)) {
		yield* Effect.die(new Error(`Admin detail path ${route.detail?.path} must be under page path ${route.path}`));
	}
	return detail === undefined ? [page] : [page, detail];
});

export const validateAdminRoutes = Effect.fnUntraced(function* (routes: readonly AdminRoute[]) {
	const paths: string[] = [];
	for (const route of routes) {
		for (const path of yield* validateRoutePaths(route)) {
			const normalized = path.replace(/\$[^/]+/gu, "$");
			if (paths.includes(normalized)) {
				yield* Effect.die(new Error(`Duplicate admin path: ${normalized}`));
			}
			const existing = paths.find((candidate) => overlaps(candidate, normalized));
			if (existing !== undefined) {
				yield* Effect.die(new Error(`Overlapping admin paths: ${existing} and ${normalized}`));
			}
			paths.push(normalized);
		}
	}
});
