import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { adminNotesWire } from "#generated/modules/notes/admin/Statistics.ts";
import { Read } from "#modules/notes/server/admin/Read.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

export const Statistics = defineModule({
	middleware: permissionMiddleware(ReadStatistics),
	name: "admin.notes",
	operations: [Read],
	wire: adminNotesWire,
});
