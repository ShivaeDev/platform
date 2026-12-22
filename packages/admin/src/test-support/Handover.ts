import { Effect } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { adminHandoverWire } from "#generated/test-support/Handover.ts";
import { TasksPermission } from "#test/taskPermission.ts";

const Note = query("note", {
	readPolicy: () => Effect.map(SessionUser, (user) => user.role === "owner"),
	reads: () => [],
	*run() {
		return yield* Effect.succeed("the spare key is in the safe");
	},
});

// Everyone who reads the tasks opens the page; its note is for the owner alone.
export const Handover = defineModule({ middleware: TasksPermission, name: "admin.handover", operations: [Note], wire: adminHandoverWire });
