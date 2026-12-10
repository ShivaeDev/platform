import { contract } from "@shivaedev/contract/contract.ts";
import { adminPage } from "#page.ts";
import { JobsPermission } from "#permissions.ts";
import { Profile } from "#test/pages.ts";

export interface RoutePaths {
	readonly detail?: string;
	readonly path: string;
}

export function routePages(routes: readonly RoutePaths[]) {
	return routes.map(({ detail, path }, index) =>
		adminPage({
			contract: contract(`admin.routes.${index}`, { queries: [Profile] }),
			permission: JobsPermission,
			route: { path, title: `Page ${index}`, ...(detail === undefined ? {} : { detail: { path: detail, title: `Detail ${index}` } }) },
		}),
	);
}
