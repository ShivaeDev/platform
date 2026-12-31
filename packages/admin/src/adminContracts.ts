import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { UsersPage } from "#users/Page.ts";

function contractOf<TContract>({ contract }: { readonly contract: TContract }): TContract {
	return contract;
}

// What the admin pages that every app has read, for its `connect`.
export const adminContracts = {
	adminErrors: contractOf(ErrorsPage),
	adminJobs: contractOf(JobsPage),
	adminOverview: contractOf(OverviewPage),
	adminSessions: contractOf(SessionsPage),
	adminUsers: contractOf(UsersPage),
};
