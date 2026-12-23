import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { Statistics } from "#generated/modules/notes/admin/Statistics.ts";
import { NoteStatisticsView } from "#modules/notes/client/admin/StatisticsView.tsx";

export const statisticsScreen = adminScreen({ contract: Statistics, path: "/admin/notes", title: "Note statistics" }, () => ({
	component: NoteStatisticsView,
}));
