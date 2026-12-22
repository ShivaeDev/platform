import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { adminPage } from "@shivaedev/admin/page.ts";
import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import type { AppModule } from "#AppModule.ts";
import { ReadNotes } from "#test/notes-app/access.ts";
import { notes } from "#test/notes-app/tables.ts";

class StatisticsPermission extends permissionMiddleware<StatisticsPermission>()("notes-app/StatisticsPermission", ReadNotes.any) {}

const Titles = query("titles", {
	readPolicy: () => Effect.succeed(true),
	reads: () => [notes.list],
	*run() {
		const sql = yield* SqlClient.SqlClient;
		const [row] = yield* sql<{ lists: string; notes: string }>`select count(distinct "listId") as lists, count(*) as notes from notes`;
		return `${row?.notes ?? "no"} notes on ${row?.lists ?? "no"} lists`;
	},
});

const Statistics = defineModule({
	name: "admin.statistics",
	operations: [Titles],
	wire: { titles: { rejections: {}, success: Schema.String } },
});

export const StatisticsPage = adminPage({
	contract: Statistics,
	permission: StatisticsPermission,
	route: { path: "/admin/statistics", title: "Statistics" },
});

// The whole registration is one admin page: no name, no group and no services.
export const statisticsModule = { admin: [serveAdminPage(StatisticsPage, Statistics)] } satisfies AppModule;
