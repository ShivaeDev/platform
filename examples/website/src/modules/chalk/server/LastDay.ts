import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { NoteRepository, WiperPathRepository } from "#modules/chalk/server/repositories.ts";
import { toPublicNotes } from "#modules/chalk/server/toPublicNotes.ts";
import { toPublicWiperPaths } from "#modules/chalk/server/toPublicWiperPaths.ts";

const MAX_NOTES = 60;
const MAX_WIPER_PATHS = 2000;

// The newest chalk of the last 24 hours, which the page can replay. It includes "swept" notes, which the janitor removed because of their age.
// It leaves out "wiped" ones, because visitors wipe away what nobody should have to read.
export const LastDay = query("lastDay", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const dayAgo = DateTime.subtract(yield* DateTime.now, { days: 1 });
		const newestNotes = yield* (yield* NoteRepository).findMany({
			limit: MAX_NOTES,
			orderBy: { direction: "desc", field: "id" },
			where: { createdAt: { gte: dayAgo }, stage: { in: ["live", "swept"] }, userId: anyone },
		});
		const newestWiperPaths = yield* (yield* WiperPathRepository).findMany({
			limit: MAX_WIPER_PATHS,
			orderBy: { direction: "desc", field: "id" },
			where: { savedAt: { gte: dayAgo } },
		});
		return { notes: (yield* toPublicNotes(newestNotes)).toReversed(), wiperPaths: yield* toPublicWiperPaths(newestWiperPaths) };
	},
});
