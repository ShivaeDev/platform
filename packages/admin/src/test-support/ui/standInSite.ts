import { Route } from "effect/ui";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { anybody, signedIn, signedOut } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import { adminArea } from "#client/ui/adminArea.ts";
import { adminPages } from "#client/ui/adminPages.ts";
import { Tasks } from "#generated/test-support/Tasks.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { homePage } from "#test/ui/homePage.ts";
import { UsersPage } from "#users/Page.ts";

const area = adminArea({
	AdminJobs: JobsPage,
	AdminOverview: OverviewPage,
	AdminTasks: { contract: Tasks, detail: { path: "/admin/tasks/$title", title: "Task" }, path: "/admin/tasks", title: "Tasks" },
	AdminUsers: UsersPage,
});
const SiteRoute = Route.union({ ...area.routes, Home: Route.make("/"), Missing: Route.make("/*"), SignIn: Route.make("/sign-in") });

// An app that draws every admin page itself.
export function standInSite(auth: VisitorAuth, hasArea: boolean) {
	const { api, client } = connect(area.contracts, { url: "memory://admin-area" });
	const Home = homePage(hasArea ? area.menu : () => []);
	return sessionApp(SiteRoute, {
		auth,
		client,
		pages: {
			...adminPages(area, {
				api,
				screens: {
					AdminErrors: signedIn((h) => h.h2("Every error")),
					AdminJobs: signedIn((h) => h.h2("Every job")),
					AdminOverview: signedIn((h) => h.h2("Every number")),
					AdminTasks: signedIn((h) => h.h2("Open tasks")),
					AdminTasksDetail: signedIn((h) => h.h2("One task")),
					AdminUsers: signedIn((h) => h.h2("Every user")),
					AdminUsersDetail: signedIn((h) => h.h2("One user")),
				},
			}),
			Home: signedIn((h) => Home(h, {})),
			Missing: anybody((h) => h.h1("Page not found")),
			SignIn: signedOut((h) => h.h1("Sign in")),
		},
	});
}
