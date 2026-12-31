import { Schema } from "effect";
import { Route, Router } from "effect/ui";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import { adminContracts } from "#adminContracts.ts";
import { adminRoutes } from "#adminRoutes.ts";
import { withAdmin } from "#client/ui/withAdmin.ts";
import { homePage } from "#test/ui/homePage.ts";
import { MissingPage, SignInPage } from "#test/ui/otherPages.ts";
import { standInPages } from "#test/ui/standInPages.ts";

const own = { HomePage: Route.make("/"), MissingPage: Route.make("/*"), SignInPage: Route.make("/sign-in") };
const PlainRoute = Route.union(own);
const AdminRoute = Router.navigable(
	Route.union({
		...adminRoutes,
		...own,
		EveryErrorPage: Route.make("/admin/errors"),
		EveryJobPage: Route.make("/admin/jobs"),
		EveryNumberPage: Route.make("/admin/overview"),
		EveryUserPage: Route.make("/admin/users"),
		TaskPage: Route.make("/admin/tasks/:title", { params: { title: Schema.String } }),
		TasksPage: Route.make("/admin/tasks"),
	}),
);
const links = [
	["Overview", AdminRoute.AdminOverviewPage],
	["People", AdminRoute.AdminUsersPage],
	["Tasks", AdminRoute.TasksPage],
	["Errors", AdminRoute.AdminErrorsPage],
	["Jobs", AdminRoute.AdminJobsPage],
	["Sessions", AdminRoute.AdminSessionsPage],
] as const;

// An app that draws every admin page itself, or has no admin area.
export function standInSite(auth: VisitorAuth, hasArea: boolean) {
	const { api, client } = connect(adminContracts, { url: "memory://admin-area" });
	const others = { MissingPage, SignInPage };
	return hasArea
		? sessionApp(AdminRoute, { auth, client, pages: withAdmin(api, { ...others, ...standInPages, HomePage: homePage(links) }) })
		: sessionApp(PlainRoute, { auth, client, pages: { ...others, HomePage: homePage([]) } });
}
