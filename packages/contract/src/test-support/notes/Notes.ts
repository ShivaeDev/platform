import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { defineModule } from "#defineModule.ts";
import { commands, commandWire } from "#test/notes/commands.ts";
import { queries, queryWire } from "#test/notes/queries.ts";

export const Notes = defineModule({
	middleware: MaybeAuthenticated,
	name: "notes",
	operations: [...queries, ...commands],
	wire: { ...queryWire, ...commandWire },
});
