import { expect, it } from "vitest";
import { permission } from "#permission.ts";
import { role } from "#role.ts";
import { roleSet } from "#roleSet.ts";

it("a role declared again under a name the compiler cannot check keeps the permissions of its first declaration", () => {
	const ReadUsers = permission("users.read");
	const AssignRoles = permission("roles.assign");
	const repeated: string = "reader";
	const access = roleSet(role("reader", [ReadUsers]), role(repeated, [AssignRoles]));

	expect(access.grants("reader")).toStrictEqual([ReadUsers]);
});
