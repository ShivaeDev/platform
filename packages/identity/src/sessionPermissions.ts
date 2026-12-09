import { permission } from "@shivaedev/access/permission.ts";
import { permissionMiddleware } from "#permissionMiddleware.ts";

export const ManageSessions = permission("sessions.manage");
export class SessionsPermission extends permissionMiddleware<SessionsPermission>()("@shivaedev/identity/SessionsPermission", ManageSessions) {}
