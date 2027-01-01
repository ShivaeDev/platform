import { Effect } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import type { initialize } from "#modules/chalk/server/note-reader/initialize.ts";
import { NoteRepository } from "#modules/chalk/server/repositories.ts";

// Notes are numbered in blocks, which are notes with consecutive ids. Everybody may read them, and the newest come first.
export function readBlocks(readsAtOnce: Effect.Success<typeof initialize>) {
	return Effect.fn("NoteReader.readBlocks")(function* (blocks: readonly number[]) {
		const notes = yield* NoteRepository;
		const read = notes.findMany({ orderBy: { direction: "desc", field: "id" }, where: { block: { in: blocks }, userId: anyone } });
		return yield* readsAtOnce.withPermits(1)(read);
	});
}
