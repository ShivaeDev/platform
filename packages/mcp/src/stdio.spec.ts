import { expect } from "vitest";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { failingStart, olderClientStory, stdioStory } from "#test/stdio/stdioStory.ts";

const TOOLS = ["readFile", "holdFile", "journal", "balance", "reconcile"];

stdioStory.it(
	"a program on Alice's computer serves its tools: a cancelled call closes its file, a failure stays on stderr without its password, and closing ends the program and what still runs",
	[],
	function* ({ calls, cancels, closes, errorOutput, exitCode, holdsFile, journal, keptJournal, reports, strayOutput, tools }) {
		yield* outcomes([
			["its tools", () => tools(), TOOLS],
			["a call", () => calls("readFile"), "file contents"],
			["a tool it does not have", () => calls("audit"), "no such tool"],
		]);

		yield* holdsFile(1);
		yield* cancels();
		yield* outcomes([
			["the file of the cancelled call", () => journal(2), "opened, closed"],
			["the next call", () => calls("readFile"), "file contents"],
			["a tool that recovers and reports", () => calls("balance"), "cached balance"],
			["a tool that crashes", () => calls("reconcile"), { failed: [UNEXPECTED_WORDING] }],
		]);

		yield* holdsFile(3);
		yield* closes();
		yield* outcomes([
			["the program", () => exitCode(), 0],
			["the file that was still open", () => keptJournal(), "opened, closed, opened, closed"],
			[
				"stderr",
				() => errorOutput(),
				[
					"ERROR postgres://<redacted>@db.internal refused the connection",
					"ERROR postgres://<redacted>@db.internal returned a row the ledger cannot decode",
				],
			],
			["stdout beside the protocol", () => strayOutput(), []],
			["the program's own error tracker", () => reports(), expect.stringContaining("returned a row the ledger cannot decode")],
		]);
	},
);

olderClientStory.it("a client that speaks the protocol of November 2025 is served too", [], function* ({ calls, closes, exitCode, tools }) {
	yield* outcomes([
		["its tools", () => tools(), TOOLS],
		["a call", () => calls("readFile"), "file contents"],
	]);

	yield* closes();

	yield* outcomes([["the program", () => exitCode(), 0]]);
});

failingStart.it("a program that cannot start says why on stderr and leaves stdout empty", [], function* ({ starts }) {
	const { exitCode, stderr, stdout } = yield* starts();

	yield* outcomes([
		["exit code", exitCode, 1],
		["stdout", stdout, ""],
		["stderr, its own log", stderr, expect.stringContaining("reading settings")],
		["stderr, the reason", stderr, expect.stringContaining('ConfigError: SchemaError(Expected string\n  at ["MCP_STORY_MISSING_SETTING"])')],
	]);
});
