import { Effect } from "effect";
import { hasPermission, type Permission } from "@shivaedev/access/permission.ts";
import { forbidden } from "@shivaedev/access/refusal.ts";
import type { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "#identity.ts";

export function requirePermission(permission: Permission): Effect.Effect<void, Forbidden, SessionUser> {
	return Effect.flatMap(SessionUser, (user) => (hasPermission(user.permissions, permission) ? Effect.void : Effect.fail(forbidden(permission))));
}
