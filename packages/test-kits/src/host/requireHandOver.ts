import { Effect, Schema } from "effect";
import { AccountHandOvers } from "@shivaedev/identity/server/AccountHandOvers.ts";
import { markedColumns, SHARED } from "@shivaedev/sql/markedColumns.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";

export class NobodyHandsOver extends Schema.TaggedError<NobodyHandsOver>()("NobodyHandsOver", { tables: Schema.Array(Schema.String) }) {
	override get message() {
		return `A deleted account takes its rows out of these tables, which a group shares:\n${this.tables.join("\n")}\nNo registration says what then happens to the group, such as a flat that nobody lives in any more. Write beforeAccountDeletion in one: call there what leaving the group calls. When nothing has to happen, write beforeAccountDeletion: () => Effect.void.`;
	}
}

// A table with both marks says who belongs to what, and only the app knows what a group needs when somebody is gone.
export const requireHandOver = Effect.fn("TestKits.requireHandOver")(function* () {
	const owned = yield* (yield* RepositoryModels).owned;
	const tables = owned.filter(({ model }) => markedColumns(model.fields, SHARED).length > 0).map(({ table }) => table);
	if (tables.length > 0 && (yield* AccountHandOvers).length === 0) {
		return yield* new NobodyHandsOver({ tables });
	}
});
