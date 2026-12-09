import { RpcMiddleware } from "effect/rpc";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { Identity, SessionUser } from "#identity.ts";
import { IdentityFailures } from "#middleware.ts";

export function permissionMiddleware<TSelf>() {
	return <const TName extends string>(name: TName, permission: Permission) =>
		Object.assign(RpcMiddleware.Service<TSelf, { provides: Identity | SessionUser }>()(name, { error: IdentityFailures }), { permission });
}
