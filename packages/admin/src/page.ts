import { Option } from "effect";
import type { Rpc } from "effect/rpc";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { RpcsOf } from "@shivaedev/contract/RpcsOf.ts";
import { checkedPermission, type PermissionCheck } from "@shivaedev/identity/permissionMiddleware.ts";

export interface AdminDetail {
	readonly path: string;
	readonly title: string;
}

export interface AdminRoute {
	readonly detail?: AdminDetail;
	readonly path: string;
	readonly permission: Permission;
	readonly title: string;
}

interface Operations {
	readonly requests: ReadonlyMap<string, Rpc.Any>;
}

type Unchecked<TRpc> = TRpc extends unknown ? ([Extract<Rpc.Middleware<TRpc>, PermissionCheck>] extends [never] ? TRpc : never) : never;

// Every operation asks for a permission, the change subscription included, so nobody follows a page that they may not open.
export type ChecksPermission<TContract> = [Unchecked<RpcsOf<TContract>>] extends [never]
	? unknown
	: { readonly "An admin page needs a permission: give its module middleware: permissionMiddleware(YourPermission)": never };

function middlewaresOf(rpc: Rpc.Any): readonly unknown[] {
	return "middlewares" in rpc && rpc.middlewares instanceof Set ? [...rpc.middlewares] : [];
}

export function permissionOf({ requests }: Operations): Option.Option<Permission> {
	const permissions = [...requests.values()].map((rpc) => Option.firstSomeOf(middlewaresOf(rpc).map(checkedPermission)));
	return permissions.every(Option.isSome) ? Option.flatten(Option.fromUndefinedOr(permissions[0])) : Option.none();
}
