import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { AssignRoles } from "#roles.ts";
import { ManageSessions } from "#sessionPermissions.ts";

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
export type AppRole = typeof Roles.Role.Type;
