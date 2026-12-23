import { Context, Data, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import type { AccountHandOver } from "@shivaedev/identity/server/AccountHandOvers.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

class DeskLocked extends Data.TaggedError("DeskLocked") {}

// What the office does for a person who leaves. A story changes it while the host runs.
export class Departures extends Context.Service<
	Departures,
	{ readonly clearedDesks: string[]; deskLocked: boolean; notesGoTo: string | undefined }
>()("@shivaedev/admin/test/Departures") {}

class NotesHandOver extends Context.Service<NotesHandOver, AccountHandOver>()("@shivaedev/admin/test/NotesHandOver") {
	static readonly layer = Layer.effect(
		NotesHandOver,
		Effect.map(Effect.all([Departures, SqlClient.SqlClient]), ([departures, sql]) => ({
			handOver: (userId) =>
				departures.notesGoTo === undefined ? Effect.void : sql`update notes set user_id = ${departures.notesGoTo} where user_id = ${userId}`,
		})),
	);
}

class DeskHandOver extends Context.Service<DeskHandOver, AccountHandOver>()("@shivaedev/admin/test/DeskHandOver") {
	static readonly layer = Layer.effect(
		DeskHandOver,
		Effect.map(Departures, (departures) => ({
			handOver: (userId) => (departures.deskLocked ? Effect.fail(new DeskLocked()) : Effect.sync(() => departures.clearedDesks.push(userId))),
		})),
	);
}

export const notesDeparture = { accountHandOver: NotesHandOver, name: "notes-departure", services: NotesHandOver.layer } satisfies AppModule;
export const deskDeparture = { accountHandOver: DeskHandOver, name: "desk-departure", services: DeskHandOver.layer } satisfies AppModule;
