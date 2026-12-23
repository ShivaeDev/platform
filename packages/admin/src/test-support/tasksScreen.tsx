import { adminScreen } from "#client/adminApp.ts";
import { Tasks } from "#generated/test-support/Tasks.ts";

export const tasksScreen = adminScreen(
	{ contract: Tasks, detail: { path: "/admin/tasks/$title", title: "Task" }, path: "/admin/tasks", title: "Tasks" },
	() => ({ component: () => <h1>Open tasks</h1>, detail: { component: () => <h1>One task</h1> } }),
);
