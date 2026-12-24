import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { userKeys } from "@shivaedev/identity/users.ts";
import { adminOverviewWire } from "#generated/Overview.ts";
import { ReadUsage } from "#permissions.ts";
import { readOverview } from "#server/usage/reads.ts";
import { usageKeys } from "#usage/keys.ts";

const Read = query("read", {
	reads: () => [usageKeys.list, userKeys.list],
	*run() {
		return yield* readOverview();
	},
});

export const Overview = defineModule({
	middleware: permissionMiddleware(ReadUsage),
	name: "admin.overview",
	operations: [Read],
	wire: adminOverviewWire,
});
