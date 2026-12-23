import { useRouteContext } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { JobsView } from "@shivaedev/admin/client/JobsView.ts";
import { UsersView } from "@shivaedev/admin/client/UsersView.ts";
import { JobsPage } from "@shivaedev/admin/jobs/Page.ts";
import { SessionsPage } from "@shivaedev/admin/sessions/Page.ts";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { AdminSessions } from "#client/admin/Sessions.tsx";

export const jobsScreen = adminScreen(JobsPage, (jobs) => ({
	component: (): ReactElement => <JobsView api={jobs} />,
}));

export const usersScreen = adminScreen(UsersPage, (users) => ({
	component: (): ReactElement => <UsersView api={users} />,
}));

export const sessionsScreen = adminScreen(SessionsPage, (sessions) => ({
	component: (): ReactElement => {
		const { auth, session } = useRouteContext({ from: "__root__" });
		return <AdminSessions auth={auth} client={sessions} currentSessionId={session()?.session?.id} />;
	},
}));
