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

const BACKGROUNDS = [
	[
		"has a background on its root, over another one on its body",
		"html { background-color: rgb(1, 2, 3) } body { background-color: rgb(4, 5, 6) }",
		"#010203",
	],
	["has no background of its own", "body { background-color: transparent }", "#0d1117"],
	["has a color that this document cannot draw", "body { background-color: rgba(10, 20, 30, 0.5) }", "#0d1117"],
] as const;

for (const [what, css, color] of BACKGROUNDS) {
	nativeShell.it(
		`on Android, a page that ${what} is surrounded by ${color}`,
		[pageStyle(what, css), installed("Android", { login: "alice" })],
		function* ({ barsBackground }) {
			expect(yield* barsBackground()).toBe(color);
		},
	);
}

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
	"on Android, the area around the page follows a color that its body sets for itself",
	[installed("Android", { login: "alice" })],
	function* ({ barsBackground, setsBodyColor }) {
		yield* setsBodyColor("rgb(4, 5, 6)");

		expect(yield* barsBackground()).toBe("#040506");
	},
);

nativeShell.it(
	"on Android, the area around a page that follows the phone's own theme turns dark with the phone",
	[
		pageStyle(
			"follows the phone",
			"body { background-color: rgb(1, 2, 3) } @media (prefers-color-scheme: dark) { body { background-color: rgb(4, 5, 6) } }",
		),
		installed("Android", { login: "alice" }),
	],
	function* ({ barsBackground, phoneTurns }) {
		expect(yield* barsBackground()).toBe("#010203");

		yield* phoneTurns("dark");

		expect(yield* barsBackground()).toBe("#040506");
	},
);

nativeShell.it(
	"on Android, the area around the page takes the color at which a transition of its body ends",
	[pageStyle("has a color", "body { background-color: rgb(1, 2, 3) }"), installed("Android", { login: "alice" })],
	function* ({ barsBackground, transitionEnds }) {
		yield* transitionEnds("body { background-color: rgb(4, 5, 6) }");

		expect(yield* barsBackground()).toBe("#040506");
	},
);
