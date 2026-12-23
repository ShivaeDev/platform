import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";

export const UseTools = permission("tools.use");
export const ManageTools = permission("tools.manage");
export const TestRoles = roleSet(
	role("user", []),
	role("operator", [UseTools]),
	role("auditor", [UseTools.any]),
	role("admin", [UseTools]),
	role("owner", [ManageTools]),
	role("admin,owner", [UseTools, ManageTools]),
);
