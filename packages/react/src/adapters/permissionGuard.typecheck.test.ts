import { createRootRouteWithContext, createRoute, createRouter } from "@tanstack/react-router";
import { expectTypeOf } from "vitest";
import { permission } from "@shivaedev/access/permission.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { permissionGuard } from "#adapters/permissionGuard.ts";
import { signInRedirect } from "#signInRedirect.ts";

const root = createRootRouteWithContext<{ readonly session: () => PermissionSession | null }>()({
	beforeLoad: ({ context, location, matches }) =>
		permissionGuard({ location, matches, session: context.session, signedOut: signInRedirect("/login") }),
});
const note = createRoute({
	getParentRoute: () => root,
	loader: ({ params }) => ({ id: params.id }),
	path: "/notes/$id",
	staticData: { permission: permission("notes.read") },
});
export const router = createRouter({ context: { session: () => null }, routeTree: root.addChildren([note]) });
expectTypeOf<typeof note.types.loaderData>().toEqualTypeOf<{ id: string }>();
expectTypeOf<typeof note.types.allParams.id>().toEqualTypeOf<string>();
expectTypeOf<typeof note.types.fullPath>().toEqualTypeOf<"/notes/$id">();
expectTypeOf<typeof root.types.allContext>().toMatchTypeOf<{ readonly session: () => PermissionSession | null }>();
expectTypeOf<typeof root.types.allContext>().not.toBeAny();
