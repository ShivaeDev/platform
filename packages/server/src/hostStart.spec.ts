import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";

notesApp.it(
	"a host reads its settings, migrates and puts the app together with them, opens its services and builds its routes, answers nobody before all of that is done, and closes its settings last",
	[],
	function* ({ countsFromNow, noticed, openings, stagedAnswers, stagedCloses, stagedStarts }) {
		yield* countsFromNow();

		expect(yield* stagedStarts("home")).toBe("started");

		const steps = ["settings read", "migrated home", "app put together for home", "routes built"].map((step) => `${step}, calls are refused`);
		yield* outcomes([
			["steps", () => noticed(), steps],
			["services opened", () => openings(), 1],
			["first call", () => stagedAnswers(), "Notes for everybody"],
		]);

		yield* stagedCloses();

		yield* outcomes([["steps after the close", () => noticed(), [...steps, "settings closed"]]]);
	},
);

notesApp.it(
	"wrong settings stop a start before it migrates, with the password and the workspace masked in its log, and a failed migration stops it before the app is put together",
	[],
	function* ({ countsFromNow, noticed, openings, stagedLog, stagedStarts }) {
		yield* countsFromNow();

		expect(yield* stagedStarts("")).toBe("No workspace at postgres://notes:hidden-password@localhost/notes");
		yield* outcomes([
			["steps", () => noticed(), ["settings read, calls are refused"]],
			[
				"log",
				() => stagedLog("postgres://<redacted>@localhost/notes"),
				{ annotations: { app: "notes", password: "<redacted>", workspace: "<redacted>" }, secrets: [] },
			],
		]);

		yield* countsFromNow();

		expect(yield* stagedStarts("home", "badly")).toBe('Migration "3_staged" failed');
		yield* outcomes([
			["steps", () => noticed(), ["settings read, calls are refused", "migrated home, calls are refused", "settings closed"]],
			["services opened", () => openings(), 0],
		]);
	},
);
