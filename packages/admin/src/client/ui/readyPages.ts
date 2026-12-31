import { onDemand } from "@shivaedev/client/ui/onDemand.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { ManageSessions } from "@shivaedev/identity/roles.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { ReadErrors, ReadJobs, ReadUsage, ReadUsers } from "#permissions.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";
import { PERSON_PATH } from "#users/personPath.ts";

// The admin pages that every app has. The code of each comes when somebody opens it.
export function readyPages() {
	return {
		AdminErrorsPage: onDemand({
			load: () => import("#client/ui/ErrorList.ts"),
			page: ({ ErrorList }) => page(ErrorsPage.path, { title: ErrorsPage.title, view: (h) => ErrorList(h), who: ReadErrors }),
			path: ErrorsPage.path,
			title: ErrorsPage.title,
			who: ReadErrors,
		}),
		AdminJobsPage: onDemand({
			load: () => import("#client/ui/jobs/Screen.ts"),
			page: ({ JobsScreen }) =>
				page(JobsPage.path, {
					search: JobsPage.search,
					title: JobsPage.title,
					view: (h, { search }) => JobsScreen(h, { asked: search.queue }),
					who: ReadJobs,
				}),
			path: JobsPage.path,
			title: JobsPage.title,
			who: ReadJobs,
		}),
		AdminOverviewPage: onDemand({
			load: () => import("#client/ui/overview/Screen.ts"),
			page: ({ OverviewScreen }) => page(OverviewPage.path, { title: OverviewPage.title, view: (h) => OverviewScreen(h), who: ReadUsage }),
			path: OverviewPage.path,
			title: OverviewPage.title,
			who: ReadUsage,
		}),
		AdminPersonPage: onDemand({
			load: () => import("#client/ui/people/PersonView.ts"),
			page: ({ PersonView }) => page(PERSON_PATH, { title: UsersPage.detail.title, view: (h, { params }) => PersonView(h, params), who: ReadUsers }),
			path: PERSON_PATH,
			title: UsersPage.detail.title,
			who: ReadUsers,
		}),
		AdminSessionsPage: onDemand({
			load: () => import("#client/ui/SessionsScreen.ts"),
			page: ({ SessionsScreen }) =>
				page(SessionsPage.path, {
					title: SessionsPage.title,
					view: (h, { session }) => SessionsScreen(h, { own: session.session.id }),
					who: ManageSessions,
				}),
			path: SessionsPage.path,
			title: SessionsPage.title,
			who: ManageSessions,
		}),
		AdminUsersPage: onDemand({
			load: () => import("#client/ui/PeopleList.ts"),
			page: ({ PeopleList }) => page(UsersPage.path, { title: UsersPage.title, view: (h) => PeopleList(h), who: ReadUsers }),
			path: UsersPage.path,
			title: UsersPage.title,
			who: ReadUsers,
		}),
	};
}
