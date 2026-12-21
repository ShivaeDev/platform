import { Schema } from "effect";
import { permission } from "@shivaedev/access/permission.ts";

export const AssignRoles = permission("roles.assign");
export const DeleteUsers = permission("users.delete");
export class LastRoleAssigner extends Schema.TaggedError<LastRoleAssigner>()("LastRoleAssigner", {
	userId: Schema.String.annotate({ sensitive: true }),
}) {}
