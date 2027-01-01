import { defineService } from "@shivaedev/service/defineService.ts";
import { initialize } from "#modules/chalk/server/note-reader/initialize.ts";
import { readBlocks } from "#modules/chalk/server/note-reader/readBlocks.ts";
import { NoteRepository } from "#modules/chalk/server/repositories.ts";

// Reads the notes on the chalkboard, which are its texts and drawn lines, for everybody who has the page open.
export const NoteReader = defineService({
	id: "website/NoteReader",
	initialize,
	methods: (readsAtOnce) => ({ readBlocks: readBlocks(readsAtOnce) }),
	requires: [NoteRepository],
});
