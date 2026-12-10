import type { AdminRoute } from "#page.ts";

export const ADMIN_INDEX = "/admin";

function segments(path: string): readonly string[] {
	return path.replace(/\/$/u, "").split("/");
}

function isParameter(segment: string): boolean {
	return segment.startsWith("$") || /^\{-?\$[^}]*\}$/u.test(segment);
}

function matchesPath(declared: string, pathname: readonly string[]): boolean {
	const expected = segments(declared);
	return (
		expected.length === pathname.length
		&& expected.every((segment, index) => (isParameter(segment) ? pathname[index] !== "" : segment === pathname[index]))
	);
}

export function isAdminIndex(pathname: string): boolean {
	return segments(pathname).join("/") === ADMIN_INDEX;
}

export function isAdminPath(pathname: string): boolean {
	return isAdminIndex(pathname) || pathname.startsWith(`${ADMIN_INDEX}/`);
}

// The page whose path or detail path the location has; the admin index belongs to no page.
export function matchAdminRoute(routes: readonly AdminRoute[], pathname: string): AdminRoute | undefined {
	const actual = segments(pathname);
	return (
		routes.find((route) => matchesPath(route.path, actual))
		?? routes.find((route) => route.detail !== undefined && matchesPath(route.detail.path, actual))
	);
}
