import { Effect } from "effect";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";

const WAIT_PER_VISITOR_MS = 10;
const LONGEST_WAIT_MS = 2000;

// Every piece of a line makes the server read the chalkboard again for each visitor who has it open. A query waits here before it reads, longer
// the more visitors there are, and then answers with everything that was saved in the meantime. So a crowd gets fewer updates, and a small group
// notices nothing. A query runs again when something that it read changes. Who is here only sets the wait, so that read is hidden from the recorder.
// Otherwise everybody who arrives would make the server read the chalkboard again for all.
export const waitInCrowd = Effect.gen(function* () {
	const openPages = yield* (yield* LiveServer).whoIsHere().pipe(Effect.provideService(ReadRecorder, () => Effect.void));
	const visitorCount = openPages.filter(({ personId }) => personId !== undefined).length;
	yield* Effect.sleep(Math.min(LONGEST_WAIT_MS, visitorCount * WAIT_PER_VISITOR_MS));
});
