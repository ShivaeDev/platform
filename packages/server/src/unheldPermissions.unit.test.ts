import { Rpc, RpcGroup } from "effect/rpc";
import { expect, it } from "vitest";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { ManageTools, UseTools } from "#test/permissions.ts";
import { unheldPermissions } from "#unheldPermissions.ts";

const group = RpcGroup.make(
	Rpc.make("tools.use").middleware(permissionMiddleware(UseTools)),
	Rpc.make("tools.useAll").middleware(permissionMiddleware(UseTools.any)),
	Rpc.make("tools.manage").middleware(permissionMiddleware(ManageTools)),
	Rpc.make("tools.repair").middleware(permissionMiddleware(ManageTools)),
);

it("names each permission that an operation asks for and no role lists, once", () => {
	expect(unheldPermissions(group, roleSet(role("member", [UseTools])))).toStrictEqual(["tools.use with .any", "tools.manage"]);
	expect(unheldPermissions(group, roleSet(role("owner", [UseTools.any, ManageTools])))).toStrictEqual([]);
});
