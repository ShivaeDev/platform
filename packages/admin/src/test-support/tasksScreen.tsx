import { adminScreen } from "#client/adminApp.ts";
import { Tasks } from "#generated/test-support/Tasks.ts";

export const tasksScreen = adminScreen(
	{ contract: Tasks, detail: { path: "/admin/tasks/$title", title: "Task" }, path: "/admin/tasks", title: "Tasks" },
	() => ({ component: () => <h2>Open tasks</h2>, detail: { component: () => <h2>One task</h2> } }),
);
