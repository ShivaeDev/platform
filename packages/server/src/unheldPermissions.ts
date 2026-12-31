import type { RpcGroup } from "effect/rpc";
import type { RoleAuth } from "#AppDescription.ts";
import { askedPermissions } from "#askedPermissions.ts";

// A page behind one of these would be missing for everybody, and nothing would say why.
export function unheldPermissions(group: RpcGroup.Any, roles: RoleAuth["roles"]): readonly string[] {
	const unheld = askedPermissions(group).filter((permission) => roles.holders(permission).length === 0);
	return [...new Set(unheld.map(({ name, strength }) => (strength === "any" ? `${name} with .any` : name)))];
}
