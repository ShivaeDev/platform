import { Effect } from "effect";
import { hasPermission, type Permission } from "@shivaedev/access/permission.ts";
import { SessionUser } from "#identity.ts";

export function permissionReadPolicy(permission: Permission): () => Effect.Effect<boolean, never, SessionUser> {
	return () => Effect.map(SessionUser, (user) => hasPermission(user.permissions, permission));
}
