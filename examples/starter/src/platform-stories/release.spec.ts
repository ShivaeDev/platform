import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { release, released } from "#platform-stories/test-support/release.ts";

release.it(
	"a deploy hands the word counts from the old worker, which finishes its note after SIGTERM and exits cleanly, to a new worker that started before its migration",
	[released("old")],
	function* ({
		alicesNotes,
		countedNote,
		migrates,
		secondsPass,
		workerExit,
		workerFinishesItsNote,
		workerIsToldToStop,
		workerStarts,
		workerStartsCounting,
	}) {
		const current = yield* workerStartsCounting("old", "Old release finishes");
		yield* workerStarts("new");
		yield* migrates("new");
		const next = yield* alicesNotes.create("New release takes over");
		yield* workerIsToldToStop("old");
		yield* secondsPass(6, "old", "new");
		expect(yield* alicesNotes.list()).toStrictEqual([
			{ ...next, wordCount: null },
			{ ...current, wordCount: null },
		]);

		yield* workerFinishesItsNote();
		yield* outcomes([
			["old worker's exit code", () => workerExit("old"), 0],
			["its note", () => countedNote(current), { ...current, version: current.version + 1, wordCount: 3 }],
			["the next note", () => countedNote(next), { ...next, version: next.version + 1, wordCount: 4 }],
		]);
	},
	60_000,
);

release.it(
	"a killed worker holds the new worker back until its heartbeat is five seconds old, and then the new worker counts the next note",
	[released("old")],
	function* ({ alicesNotes, countedNote, migrates, secondsPass, workerFinishesItsNote, workerIsKilled, workerStarts, workerStartsCounting }) {
		yield* workerStartsCounting("old", "Interrupted by the crash");
		yield* migrates("new");
		yield* workerStarts("new");
		const next = yield* alicesNotes.create("New release takes over");
		yield* workerIsKilled("old");
		yield* workerFinishesItsNote();
		yield* secondsPass(1, "new");
		expect(yield* alicesNotes.open(next)).toStrictEqual({ ...next, wordCount: null });

		yield* secondsPass(5, "new");

		expect(yield* countedNote(next)).toStrictEqual({ ...next, version: next.version + 1, wordCount: 4 });
	},
	60_000,
);
