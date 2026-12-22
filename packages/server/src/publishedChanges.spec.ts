import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { onSecondHost, signedIn, throughProxy, wrote } from "#test/notes-app/traits.ts";

const tabs = Array.from({ length: 12 }, (_, index) => `alice's tab ${index + 1}`);
const views = ["notes", "published notes"] as const;

notesApp.it(
	"one note alice saves reaches both views in each of her twelve open tabs, with her session looked up and the notes read once per view",
	[signedIn("alice", ...tabs), wrote("alice", "Buy milk")],
	function* ({ countsFromNow, notesRead, opens, sessionLookups, shownIn, writes }) {
		yield* opens(tabs, views);
		yield* countsFromNow();

		yield* writes("alice", "Call mum");

		yield* outcomes([
			["shown", () => shownIn(tabs, views), tabs.flatMap(() => views.map(() => ["Buy milk", "Buy milk, Call mum"]))],
			["reads", () => notesRead(), tabs.flatMap(() => views.map(() => "alice's notes were read"))],
			[
				"lookups",
				() => Effect.map(sessionLookups(), (devices) => devices.toSorted((left, right) => left.localeCompare(right))),
				["alice", ...tabs, ...tabs].toSorted((left, right) => left.localeCompare(right)),
			],
		]);
	},
);

notesApp.it(
	"a note on a list whose name is too long to announce is not saved, and neither host's open page hears of it",
	[signedIn("alice", "alice's tablet"), onSecondHost("alice's tablet"), wrote("alice", "Buy milk")],
	function* ({ countsFromNow, notesRead, reads, shown, watches, writes }) {
		yield* watches("alice", "notes");
		yield* watches("alice's tablet", "notes");
		yield* countsFromNow();

		const answer = yield* writes("alice", "Pack", "trip ".repeat(1600));

		expect(answer).toBe("failed with internal server error: Your notes are safe. Please try that again.");
		yield* outcomes([
			["alice", () => shown("alice", "notes"), ["Buy milk"]],
			["her tablet", () => shown("alice's tablet", "notes"), ["Buy milk"]],
			["reads", () => notesRead(), []],
			["stored", () => reads("alice", "notes"), "Buy milk"],
		]);
	},
);

notesApp.it(
	"a theme saved under a name too long to announce stays saved once, both hosts' open pages show it, and the log says why they were refreshed",
	[signedIn("alice", "alice's tablet"), onSecondHost("alice's tablet")],
	function* ({ publicationErrors, savesLongTheme, shown, themeSaves, watches }) {
		yield* watches("alice", "theme");
		yield* watches("alice's tablet", "theme");

		expect(yield* savesLongTheme("alice")).toBe("saved");

		const seen = ["alice's theme is not chosen", expect.stringMatching(/^alice's theme is dark dark /u)];
		yield* outcomes([
			["alice", () => shown("alice", "theme"), seen],
			["her tablet", () => shown("alice's tablet", "theme"), seen],
			["saves", () => themeSaves(), ["alice saved a theme"]],
			["logged", () => publicationErrors(), ["Committed command invalidation failed; resynchronizing live streams"]],
		]);
	},
);

notesApp.it(
	"when the database goes away right after alice's theme is committed, she is still told it is saved, and the log says other hosts may show the old one",
	[signedIn("alice"), throughProxy],
	function* ({ publicationErrors, savesLongTheme, storedThemes }) {
		expect(yield* savesLongTheme("alice", "the database goes away")).toBe("saved");

		yield* outcomes([
			["stored", () => storedThemes(), ["alice"]],
			[
				"logged",
				() => publicationErrors(),
				[
					"Committed command invalidation failed; resynchronizing live streams",
					"Committed command Resync broadcast failed; other hosts may remain stale",
				],
			],
		]);
	},
);

notesApp.it(
	"a release whose later migration fails opens no app and neither stores nor shows what it wrote, and the fixed release's note reaches alice's open page on the old host",
	[signedIn("alice"), wrote("alice", "Buy milk")],
	function* ({ openings, releases, shown, watches }) {
		yield* watches("alice", "notes");

		expect(yield* releases("broken")).toBe('Migration "4_unfinished" failed');
		yield* outcomes([
			["shown after the broken release", () => shown("alice", "notes"), ["Buy milk"]],
			["apps opened", () => openings(), 1],
		]);

		expect(yield* releases("fixed")).toBe("started");
		yield* outcomes([["after the fixed release", () => shown("alice", "notes"), ["Buy milk", "Buy milk, Read the guide"]]]);
	},
);
