import { Schema } from "effect";
import { adminPermission } from "@shivaedev/access/permission.ts";

export const AssignRoles = adminPermission("roles.assign");
export const DeleteUsers = adminPermission("users.delete");
export const ManageSessions = adminPermission("sessions.manage");

export class LastRoleAssigner extends Schema.TaggedError<LastRoleAssigner>()("LastRoleAssigner", {
	userId: Schema.String.annotate({ sensitive: true }),
}) {}
