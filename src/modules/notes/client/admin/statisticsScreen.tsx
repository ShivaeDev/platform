import type { ReactElement } from "react";
import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { StatisticsPage } from "#modules/notes/admin/StatisticsPage.ts";
import { NoteStatisticsView } from "#modules/notes/client/admin/StatisticsView.tsx";

export const statisticsScreen = adminScreen(StatisticsPage, (statistics) => ({
	component: (): ReactElement => <NoteStatisticsView client={statistics} />,
}));
