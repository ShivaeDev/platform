import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
import { Statistics } from "#modules/notes/admin/Statistics.ts";
import { StatisticsPage } from "#modules/notes/admin/StatisticsPage.ts";

export const adminRegistration = [serveAdminPage(StatisticsPage, Statistics)] as const;
