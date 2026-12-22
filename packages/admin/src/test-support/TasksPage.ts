import { Tasks } from "#generated/test-support/Tasks.ts";
import { adminPage } from "#page.ts";
import { TasksPermission } from "#test/taskPermission.ts";

export const TasksPage = adminPage({
	contract: Tasks,
	permission: TasksPermission,
	route: { detail: { path: "/admin/tasks/$title", title: "Task" }, path: "/admin/tasks", title: "Tasks" },
});
