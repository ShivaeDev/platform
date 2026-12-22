import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";

notesApp.it(
	"a web host reads the app's settings, checks its migrations, opens its services, makes its web options and builds its routes in that order, answers nobody before all of that is done, and closes its settings last",
	[],
	function* ({ countsFromNow, noticed, openings, stagedAnswers, stagedCloses, stagedStarts }) {
		yield* countsFromNow();

		expect(yield* stagedStarts("home")).toBe("started");

		const steps = ["settings read", "migrations of home checked", "services opened", "web options made for home", "routes built"].map(
			(step) => `${step}, calls are refused`,
		);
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
	"wrong settings stop a start before it opens the database, with the password and the workspace masked in its log, and a missing migration stops it before its services open",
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

		expect(yield* stagedStarts("home", "missing")).toBe(
			"Database migrations are not current: migration 3 (staged). Run the deployment migration command.",
		);
		yield* outcomes([
			["steps", () => noticed(), ["settings read, calls are refused", "migrations of home checked, calls are refused", "settings closed"]],
			["services opened", () => openings(), 0],
		]);
	},
);
