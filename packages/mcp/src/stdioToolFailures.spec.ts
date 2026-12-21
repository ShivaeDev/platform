import { expect } from "vitest";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ledgerStdioStory } from "#test/stdio/story.ts";
import { LEDGER_SECRET } from "#test/stdio/tools.ts";

ledgerStdioStory.it(
	"a stdio tool that dies answers the client generically, writes its cause to stderr with the password masked and keeps stdout to JSON-RPC",
	[],
	function* ({ reconcile, close, stderrMentions, stdoutLines }) {
		expect(yield* reconcile()).toStrictEqual({ failed: UNEXPECTED_WORDING });

		yield* close();

		yield* outcomes([
			["stderr carries the cause", () => stderrMentions("postgres://<redacted>@db.internal returned a row the ledger cannot decode"), true],
			["stderr leaves out the password", () => stderrMentions(LEDGER_SECRET), false],
			["stdout carries only the protocol", () => stdoutLines(), ["JSON-RPC message", "JSON-RPC message"]],
		]);
	},
);

ledgerStdioStory.it(
	"a stdio tool that dies still reports its cause to the application's own error reporter",
	[],
	function* ({ reconcile, close, applicationReports }) {
		yield* reconcile();
		yield* close();

		expect(yield* applicationReports()).toContain("returned a row the ledger cannot decode");
	},
);
