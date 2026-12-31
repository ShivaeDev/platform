import { Option } from "effect";
import { onDemand } from "@shivaedev/client/ui/onDemand.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { adminContracts } from "#adminContracts.ts";
import type { BesideError } from "#client/ui/errorCard.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { permissionOf } from "#page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";
import { PERSON_PATH } from "#users/personPath.ts";

export type AdminClients = { readonly [K in keyof typeof adminContracts]: ContractClient<(typeof adminContracts)[K]> };

export interface AdminOptions {
	// Shown inside each error on the Errors page, for an app that knows more about it.
	readonly besideError?: BesideError | undefined;
	readonly roleNames?: Readonly<Record<string, string>> | undefined;
}

function known<TPage extends { readonly contract: ClientContract; readonly path: string; readonly title: string }>({ contract, path, title }: TPage) {
	return { path, title, who: Option.getOrThrow(permissionOf(contract)) };
}

// The admin pages that every app has. The code of each comes when somebody opens it.
export function readyPages(api: AdminClients, { besideError, roleNames = {} }: AdminOptions) {
	function roleName(role: string) {
		return (Object.hasOwn(roleNames, role) ? roleNames[role] : undefined) ?? role;
	}
	return {
		AdminErrorsPage: onDemand({
			...known(ErrorsPage),
			load: () => import("#client/ui/errorsScreen.ts"),
			page: ({ errorsScreen }) => {
				const Errors = errorsScreen(api.adminErrors, besideError);
				return page(ErrorsPage.path, { title: ErrorsPage.title, view: (h) => Errors(h, {}), who: "signedIn" });
			},
		}),
		AdminJobsPage: onDemand({
			...known(JobsPage),
			load: () => import("#client/ui/jobs/screen.ts"),
			page: ({ jobsScreen }) => {
				const Jobs = jobsScreen(api.adminJobs);
				return page(JobsPage.path, {
					search: JobsPage.search,
					title: JobsPage.title,
					view: (h, { search }) => Jobs(h, { props: { asked: search.queue } }),
					who: "signedIn",
				});
			},
		}),
		AdminOverviewPage: onDemand({
			...known(OverviewPage),
			load: () => import("#client/ui/overview/screen.ts"),
			page: ({ overviewScreen }) => {
				const Overview = overviewScreen({ errors: api.adminErrors, jobs: api.adminJobs, overview: api.adminOverview });
				return page(OverviewPage.path, { title: OverviewPage.title, view: (h) => Overview(h, {}), who: "signedIn" });
			},
		}),
		AdminPersonPage: onDemand({
			...known({ ...UsersPage, ...UsersPage.detail, path: PERSON_PATH }),
			load: () => import("#client/ui/people/personView.ts"),
			page: ({ personView }) => {
				const Person = personView(api.adminUsers, roleName);
				return page(PERSON_PATH, { title: UsersPage.detail.title, view: (h, { params }) => Person(h, { props: params }), who: "signedIn" });
			},
		}),
		AdminSessionsPage: onDemand({
			...known(SessionsPage),
			load: () => import("#client/ui/sessionsScreen.ts"),
			page: ({ sessionsScreen }) => {
				const Sessions = sessionsScreen(api.adminSessions);
				return page(SessionsPage.path, { title: SessionsPage.title, view: (h) => Sessions(h, {}), who: "signedIn" });
			},
		}),
		AdminUsersPage: onDemand({
			...known(UsersPage),
			load: () => import("#client/ui/people/screen.ts"),
			page: ({ peopleScreen }) => {
				const People = peopleScreen(api.adminUsers, roleName);
				return page(UsersPage.path, { title: UsersPage.title, view: (h) => People(h, {}), who: "signedIn" });
			},
		}),
	};
}
