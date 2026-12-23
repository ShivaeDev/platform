import { expect, it } from "vitest";
import { permission } from "#permission.ts";
import { role } from "#role.ts";
import { roleSet } from "#roleSet.ts";

it("a role declared again under a name the compiler cannot check keeps the permissions of its first declaration", () => {
	const ReadUsers = permission("users.read");
	const AssignRoles = permission("roles.assign");
	const repeated: string = "reader";
	const access = roleSet(role("reader", [ReadUsers]), role(repeated, [AssignRoles]));
	const alice = { id: "alice", role: "reader" };

	expect(access.grants("reader")).toStrictEqual([ReadUsers]);
	expect([access.canAccess(alice, ReadUsers, "alice"), access.canAccess(alice, AssignRoles, "alice")]).toStrictEqual([true, false]);
});
