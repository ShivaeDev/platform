import type { Missing, Page } from "#ui/pages.ts";

export function missingOf(page: Page<unknown> | undefined, route: unknown): Missing | undefined {
	const missing = page?.missing;
	return typeof missing === "function" ? missing(route) : missing;
}
