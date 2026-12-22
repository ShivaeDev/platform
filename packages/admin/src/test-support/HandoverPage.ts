import { Handover } from "#generated/test-support/Handover.ts";
import { adminPage } from "#page.ts";
import { TasksPermission } from "#test/taskPermission.ts";

export const HandoverPage = adminPage({
	contract: Handover,
	permission: TasksPermission,
	route: { path: "/admin/handover", title: "Handover" },
});
