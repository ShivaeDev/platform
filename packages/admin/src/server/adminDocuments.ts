import { Effect } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import type { Permission } from "@shivaedev/access/permission.ts";
import { permissionRoute } from "@shivaedev/identity/server/adapters/permissionRoute.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { isAdminIndex, isAdminPath, matchAdminRoute } from "#matchAdminRoute.ts";
import type { AdminPage } from "#page.ts";

// The index sends each viewer on to the first page they may open, so any page's permission opens it.
function requiredPermissions(pages: readonly AdminPage[], pathname: string): readonly Permission[] {
	if (isAdminIndex(pathname)) {
		return pages.map((page) => page.route.permission);
	}
	const route = matchAdminRoute(
		pages.map((page) => page.route),
		pathname,
	);
	return route === undefined ? [] : [route.permission];
}

// Every document request under /admin passes this guard before any route serves it, whichever route serves the application's documents.
export function adminDocuments(pages: readonly AdminPage[]) {
	return HttpRouter.middleware(
		Effect.gen(function* () {
			const sessions = yield* SessionPolicy;
			return (document) =>
				Effect.gen(function* () {
					const request = yield* HttpServerRequest.HttpServerRequest;
					const pathname = new URL(request.url, "http://localhost").pathname;
					if ((request.method !== "GET" && request.method !== "HEAD") || !isAdminPath(pathname)) {
						return yield* document;
					}
					const [first, ...others] = requiredPermissions(pages, pathname);
					if (first === undefined) {
						return HttpServerResponse.empty({ headers: { "cache-control": "private, no-store" }, status: HttpStatus.fromLiteral("NotFound") });
					}
					return yield* permissionRoute(first, ...others)(document).pipe(Effect.provideService(SessionPolicy, sessions));
				});
		}),
		{ global: true },
	);
}
