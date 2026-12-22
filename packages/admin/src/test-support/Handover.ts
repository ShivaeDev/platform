import { Effect } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { adminHandoverWire } from "#generated/test-support/Handover.ts";
import { ReadTasks } from "#test/taskPermission.ts";

const Note = query("note", {
	reads: () => [],
	*run() {
		return yield* Effect.succeed("the spare key is in the safe");
	},
});

// The host serves it beside the tasks, which need the same permission in its weaker form.
export const Handover = defineModule({
	middleware: permissionMiddleware(ReadTasks.any),
	name: "admin.handover",
	operations: [Note],
	wire: adminHandoverWire,
});
