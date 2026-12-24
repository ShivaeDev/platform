import { Effect, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { notesWire } from "#generated/test-support/Notes.ts";

const Rename = command("rename", {
	invalidates: () => [],
	payload: { title: Schema.String },
	*run({ title }) {
		yield* Effect.logInfo(`renamed to ${title}`);
	},
});

const Archived = query("archived", {
	payload: { note: Schema.String },
	reads: () => [],
	*run({ note }) {
		return yield* Effect.succeed({ title: note.toUpperCase() }).pipe(Effect.tap(() => Effect.die(new Error("the archive is closed"))));
	},
});

export const Notes = defineModule({ middleware: AuthenticatedUser, name: "notes", operations: [Rename, Archived], wire: notesWire });
