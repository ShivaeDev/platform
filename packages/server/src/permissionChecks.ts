import { Layer } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";
import type { PermissionCheck } from "@shivaedev/identity/permissionMiddleware.ts";
import { permissionLayer } from "@shivaedev/identity/server/permissionLayer.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { askedPermissions } from "#askedPermissions.ts";

type PermissionChecks<TRpcs extends Rpc.Any> = Layer.Layer<Extract<Rpc.Middleware<TRpcs>, PermissionCheck>, never, SessionPolicy>;

// The server half of every permission that an operation of the group names.
export function permissionChecks<TRpcs extends Rpc.Any>(group: RpcGroup.RpcGroup<TRpcs>): PermissionChecks<TRpcs>;
export function permissionChecks(group: RpcGroup.RpcGroup<Rpc.Any>): Layer.Layer<never, never, SessionPolicy> {
	return Layer.mergeAll(Layer.empty, ...askedPermissions(group).map(permissionLayer));
}
