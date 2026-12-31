import { Schema } from "effect";
import { Route } from "effect/ui";
import { ADMIN_INDEX } from "#adminIndex.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";
import { PERSON_PATH } from "#users/personPath.ts";

// The addresses of the admin pages that every app has, for its `Route.union`.
export const adminRoutes = {
	AdminErrorsPage: Route.make(ErrorsPage.path),
	AdminJobsPage: Route.make(JobsPage.path, { search: JobsPage.search }),
	AdminOverviewPage: Route.make(OverviewPage.path),
	AdminPage: Route.make(ADMIN_INDEX),
	AdminPersonPage: Route.make(PERSON_PATH, { params: { userId: Schema.String } }),
	AdminSessionsPage: Route.make(SessionsPage.path),
	AdminUsersPage: Route.make(UsersPage.path),
};
