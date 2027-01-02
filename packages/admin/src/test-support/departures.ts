import { Context, Data, Effect } from "effect";
import { SqlClient } from "effect/sql";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

class DeskLocked extends Data.TaggedError("DeskLocked") {}

// What the office does for a person who leaves. A story changes it while the host runs.
export class Departures extends Context.Service<
	Departures,
	{ readonly clearedDesks: string[]; deskLocked: boolean; notesGoTo: string | undefined }
>()("@shivaedev/admin/test/Departures") {}

export const notesDeparture = {
	beforeAccountDeletion: Effect.fn("Notes.beforeAccountDeletion")(function* (userId: string) {
		const { notesGoTo } = yield* Departures;
		const sql = yield* SqlClient.SqlClient;
		if (notesGoTo !== undefined) {
			yield* sql`update notes set user_id = ${notesGoTo} where user_id = ${userId}`;
		}
	}),
	name: "notes-departure",
} satisfies AppModule;

export const deskDeparture = {
	beforeAccountDeletion: Effect.fn("Desk.beforeAccountDeletion")(function* (userId: string) {
		const departures = yield* Departures;
		if (departures.deskLocked) {
			return yield* new DeskLocked();
		}
		departures.clearedDesks.push(userId);
	}),
	name: "desk-departure",
} satisfies AppModule;
