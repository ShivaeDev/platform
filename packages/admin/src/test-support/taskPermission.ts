import { permission } from "@shivaedev/access/permission.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";

export const ReadTasks = permission("tasks.read");
export class TasksPermission extends permissionMiddleware<TasksPermission>()("test/TasksPermission", ReadTasks) {}
