import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appNamesTheTheme, blocksStorage, opens } from "#test/notes/traits.ts";

const DARK = { browserBar: "black", page: "black" };
const LIGHT = { browserBar: "white", page: "white" };

notesApp.it(
	"once she picks dark, all her tabs turn and a reloaded page is dark from its first paint",
	[appNamesTheTheme("system"), opens("alice", "/account")],
	function* ({ alice }) {
		yield* alice.opensTab("/account");
		expect(yield* alice.look()).toStrictEqual(LIGHT);
		yield* alice.picks("Theme", "dark");
		yield* outcomes([
			["the page", () => alice.look(), DARK],
			["the picker", () => alice.pickedTheme(), "dark"],
		]);
		yield* alice.switchesTab();
		expect(yield* alice.pickedTheme()).toBe("dark");

		yield* alice.reloads();
		yield* outcomes([
			["the first paint", () => alice.firstPaint(), DARK],
			["the picker", () => alice.pickedTheme(), "dark"],
		]);
	},
);

notesApp.it(
	"an app that is dark by default stays dark on a light phone until she lets the phone decide",
	[appNamesTheTheme("dark"), opens("alice", "/account")],
	function* ({ alice }) {
		expect(yield* alice.firstPaint()).toStrictEqual(DARK);
		yield* alice.picks("Theme", "system");
		expect(yield* alice.look()).toStrictEqual(LIGHT);
		yield* alice.reloads();
		expect(yield* alice.firstPaint()).toStrictEqual(LIGHT);

		yield* alice.phoneTurns("dark");
		expect(yield* alice.look()).toStrictEqual(DARK);
	},
);

notesApp.it(
	"while her browser blocks storage, the theme she picks holds until she reloads",
	[appNamesTheTheme("system"), blocksStorage("alice"), opens("alice", "/account")],
	function* ({ alice }) {
		yield* alice.picks("Theme", "dark");
		yield* outcomes([
			["the page", () => alice.look(), DARK],
			["the picker", () => alice.pickedTheme(), "dark"],
		]);
		yield* alice.reloads();
		expect(yield* alice.firstPaint()).toStrictEqual(LIGHT);
	},
);
