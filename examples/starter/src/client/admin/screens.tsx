import { useRouteContext } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { JobsView } from "@shivaedev/admin/client/JobsView.ts";
import { UsersView } from "@shivaedev/admin/client/UsersView.ts";
import { AppAccess } from "#AppAccess.ts";
import { foundation } from "#admin/foundation.ts";
import { AdminSessions } from "#client/admin/Sessions.tsx";

export const jobsScreen = adminScreen(foundation.JobsPage, (jobs) => ({
	component: (): ReactElement => <JobsView api={jobs} queues={foundation.queues.map(({ name }) => name)} />,
}));

export const usersScreen = adminScreen(foundation.UsersPage, (users) => {
	const changeRole = users.changeRole.runtime.fn(users.changeRole.run);
	return {
		component: (): ReactElement => (
			<UsersView changeRole={changeRole} deleteUser={users.delete} list={users.list.query} roles={AppAccess.Role.literals} />
		),
	};
});

export const sessionsScreen = adminScreen(foundation.SessionsPage, (sessions) => ({
	component: (): ReactElement => {
		const { auth, session } = useRouteContext({ from: "__root__" });
		return <AdminSessions auth={auth} client={sessions} currentSessionId={session()?.session?.id} />;
	},
}));
