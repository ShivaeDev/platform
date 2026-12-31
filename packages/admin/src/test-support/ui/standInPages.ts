import type { Permission } from "@shivaedev/access/permission.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { ReadErrors, ReadJobs, ReadUsage, ReadUsers } from "#permissions.ts";
import { ReadTasks } from "#test/ReadTasks.ts";

function saying<const TPath extends `/admin/${string}`, const TTitle extends string>(path: TPath, title: TTitle, who: Permission, words: string) {
	return page(path, { title, view: (h) => h.h2(words), who });
}

// The app draws the pages that it could have ready itself, at the addresses of those, and brings one with a detail.
export const standInPages = {
	AdminErrorsPage: saying("/admin/errors", "Errors", ReadErrors, "Every error"),
	AdminJobsPage: saying("/admin/jobs", "Jobs", ReadJobs, "Every job"),
	AdminOverviewPage: saying("/admin/overview", "Overview", ReadUsage, "Every number"),
	AdminUsersPage: saying("/admin/users", "People", ReadUsers, "Every user"),
	TaskPage: saying("/admin/tasks/:title", "Task", ReadTasks, "One task"),
	TasksPage: saying("/admin/tasks", "Tasks", ReadTasks, "Open tasks"),
};
