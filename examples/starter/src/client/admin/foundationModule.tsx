import { createRoute, redirect } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { JobsView } from "@shivaedev/admin/client/JobsView.ts";
import { UsersView } from "@shivaedev/admin/client/UsersView.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { AppAccess } from "#AppAccess.ts";
import { foundation } from "#admin/foundation.ts";
import { AdminSessions } from "#client/admin/Sessions.tsx";

const contracts = { jobs: foundation.JobsPage.contract, sessions: foundation.SessionsPage.contract, users: foundation.UsersPage.contract };

export const foundationModule = clientModule(contracts, ({ jobs, sessions, users }) => {
	const changeRole = users.changeRole.runtime.fn(users.changeRole.run);
	return {
		admin: {
			...foundation.admin,
			routes: (layout) => [
				createRoute({
					component: (): ReactElement => (
						<UsersView changeRole={changeRole} deleteUser={users.delete} list={users.list.query} roles={AppAccess.Role.literals} />
					),
					getParentRoute: () => layout,
					path: foundation.UsersPage.route.path,
				}),
				createRoute({
					component: (): ReactElement => <JobsView api={jobs} queues={foundation.queues.map(({ name }) => name)} />,
					getParentRoute: () => layout,
					path: foundation.JobsPage.route.path,
				}),
				createRoute({
					component: (): ReactElement => {
						const { auth, session } = layout.useRouteContext();
						return <AdminSessions auth={auth} client={sessions} currentSessionId={session()?.session?.id} />;
					},
					getParentRoute: () => layout,
					path: foundation.SessionsPage.route.path,
				}),
			],
		},
		routes: (root) => [
			createRoute({
				beforeLoad: () => redirect({ href: foundation.JobsPage.route.path }),
				getParentRoute: () => root,
				path: "/admin",
			}),
		],
	};
});
