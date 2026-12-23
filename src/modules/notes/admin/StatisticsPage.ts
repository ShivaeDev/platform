import { adminPage } from "@shivaedev/admin/page.ts";
import { Statistics } from "#generated/modules/notes/admin/Statistics.ts";
import { StatisticsPermission } from "#modules/notes/admin/StatisticsPermission.ts";

export const StatisticsPage = adminPage({
	contract: Statistics,
	permission: StatisticsPermission,
	route: { path: "/admin/notes", title: "Note statistics" },
});
