import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { emptyDatabase, notesDeployment, releaseMigrated, signedUp, webRunning } from "#modules/notes/test-support/deployment.ts";

notesDeployment.it(
	"a new release leaves queued notes alone while the old worker finishes its job, then the old worker pauses and the new one counts them",
	[emptyDatabase, releaseMigrated("old"), webRunning(), signedUp("alice")],
	function* ({
		heartbeatWindowPasses,
		heldNoteIsReleased,
		migrates,
		noteIsHeld,
		notesOf,
		processState,
		wordCountArrives,
		wordCountBlocks,
		wordCountOf,
		workerPauses,
		workerStarts,
	}) {
		const draining = yield* notesOf("alice").create("Old release finishes");
		yield* noteIsHeld(draining);
		yield* workerStarts("old");
		yield* wordCountBlocks();
		yield* migrates("new");
		yield* workerStarts("new");
		const queued = yield* notesOf("alice").create("New release takes over");

		yield* heartbeatWindowPasses("old", "new");
		yield* outcomes([
			["draining note", () => wordCountOf("alice", draining), "not counted"],
			["queued note", () => wordCountOf("alice", queued), "not counted"],
		]);

		yield* heldNoteIsReleased();
		yield* outcomes([
			["old worker", () => workerPauses("old"), "paused"],
			["queued note", () => wordCountArrives("alice", queued), "4 words"],
			["drained note", () => wordCountArrives("alice", draining), "3 words"],
			["old worker process", () => processState("old worker"), "running"],
		]);
	},
	90_000,
);

notesDeployment.it(
	"rolling back to the old release pauses the new worker and resumes the old one, which counts new notes",
	[emptyDatabase, releaseMigrated("old"), webRunning(), signedUp("alice")],
	function* ({ migrates, notesOf, wordCountArrives, workerPauses, workerResumes, workerStarts }) {
		yield* workerStarts("old");
		yield* migrates("new");
		yield* workerStarts("new");
		expect(yield* workerPauses("old")).toBe("paused");

		yield* migrates("old");

		yield* outcomes([
			["new worker", () => workerPauses("new"), "paused"],
			["old worker", () => workerResumes("old"), "resumed"],
			["a new note", () => Effect.flatMap(notesOf("alice").create("Rollback resumes jobs"), (note) => wordCountArrives("alice", note)), "3 words"],
		]);
	},
	90_000,
);
