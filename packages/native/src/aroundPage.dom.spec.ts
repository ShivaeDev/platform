import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell, pageStyle } from "#test/shell/story.ts";

const THEMES = "body { background-color: rgb(238, 246, 255) } html.dark body { background-color: rgb(16, 32, 48) }";

nativeShell.it(
	"on Android, the area around the page has the page's color and the bars its theme, also after the theme changes",
	[pageStyle("has a light and a dark background on its body", THEMES), installed("Android", { login: "alice" })],
	function* ({ bars, barsBackground, switchesTheme }) {
		yield* outcomes([
			["around the page", () => barsBackground(), "#eef6ff"],
			["bars", () => bars(), "light"],
		]);

		yield* switchesTheme("dark");
		yield* outcomes([
			["around the page", () => barsBackground(), "#102030"],
			["bars", () => bars(), "dark"],
		]);

		yield* switchesTheme("light");
		yield* outcomes([
			["around the page", () => barsBackground(), "#eef6ff"],
			["bars", () => bars(), "light"],
		]);
	},
);

nativeShell.it(
	"on an iPhone, the bars take the page's theme and follow it",
	[installed("iOS", { login: "alice" })],
	function* ({ bars, switchesTheme }) {
		expect(yield* bars()).toBe("light");

		yield* switchesTheme("dark");
		expect(yield* bars()).toBe("dark");

		yield* switchesTheme("light");
		expect(yield* bars()).toBe("light");
	},
);

nativeShell.it(
	"on Android, a page without a color of its own has the app's around it, and any other the one that its root or else its body shows",
	[installed("Android", { login: "alice" })],
	function* ({ barsBackground, transitionEnds }) {
		expect(yield* barsBackground()).toBe("#0d1117");

		yield* transitionEnds("body { background-color: rgb(4, 5, 6) }");
		expect(yield* barsBackground()).toBe("#040506");

		// This document cannot draw a color that shines through.
		yield* transitionEnds("body { background-color: rgba(10, 20, 30, 0.5) }");
		expect(yield* barsBackground()).toBe("#0d1117");

		yield* transitionEnds("html { background-color: rgb(1, 2, 3) }");
		expect(yield* barsBackground()).toBe("#010203");
	},
);

nativeShell.it(
	"on Android, the area around the page turns dark with a phone whose theme the page follows, and takes a color that the page sets by itself",
	[
		pageStyle(
			"follows the phone",
			"body { background-color: rgb(1, 2, 3) } @media (prefers-color-scheme: dark) { body { background-color: rgb(4, 5, 6) } }",
		),
		installed("Android", { login: "alice" }),
	],
	function* ({ barsBackground, phoneTurns, setsBodyColor }) {
		expect(yield* barsBackground()).toBe("#010203");

		yield* phoneTurns("dark");
		expect(yield* barsBackground()).toBe("#040506");

		yield* setsBodyColor("rgb(7, 8, 9)");
		expect(yield* barsBackground()).toBe("#070809");
	},
);
