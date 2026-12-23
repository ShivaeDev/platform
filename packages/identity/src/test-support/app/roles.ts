import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { AssignRoles, DeleteUsers, ManageSessions } from "#roles.ts";

export const ReadNotes = permission("notes.read");
export const KeepBooks = permission("books.keep");

export const Roles = roleSet(
	role("member", [ReadNotes]),
	role("guest", []),
	role("accountant", [KeepBooks]),
	role("editor", [ReadNotes.any]),
	role("deputy", [AssignRoles]),
	role("owner", [ReadNotes, KeepBooks, AssignRoles, ManageSessions]),
);
// The same names in an app that gives roles outside the app, so no role assigns them.
export const RolesGivenElsewhere: typeof Roles = roleSet(
	role("member", [ReadNotes]),
	role("guest", []),
	role("accountant", [KeepBooks]),
	role("editor", [ReadNotes.any]),
	role("deputy", []),
	role("owner", [ReadNotes, DeleteUsers]),
);
export type AppRole = typeof Roles.Role.Type;
