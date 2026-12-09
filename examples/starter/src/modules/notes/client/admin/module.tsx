import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { Admin, StatisticsPage } from "#modules/notes/admin/pages.ts";
import { NoteStatisticsView } from "#modules/notes/client/admin/StatisticsView.tsx";

export const notesAdminModule = clientModule({ statistics: StatisticsPage.contract }, ({ statistics }) => ({
	admin: {
		...Admin,
		routes: (layout) => [
			createRoute({
				component: (): ReactElement => <NoteStatisticsView client={statistics} />,
				getParentRoute: () => layout,
				path: StatisticsPage.route.path,
			}),
		],
	},
}));
