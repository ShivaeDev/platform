import { expect } from "vitest";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ledgerStdioStory } from "#test/stdio/story.ts";
import { LEDGER_SECRET } from "#test/stdio/tools.ts";

ledgerStdioStory.it(
	"a stdio tool that dies answers the client generically, writes its cause to stderr with the password masked and keeps stdout to JSON-RPC",
	[],
	function* ({ call, close, stderrMentions, stdoutLines }) {
		expect(yield* call("reconcile")).toStrictEqual({ failed: UNEXPECTED_WORDING });

		yield* close();

		yield* outcomes([
			["stderr carries the cause", () => stderrMentions("postgres://<redacted>@db.internal returned a row the ledger cannot decode"), true],
			["stderr leaves out the password", () => stderrMentions(LEDGER_SECRET), false],
			["stdout carries only the protocol", () => stdoutLines(), ["JSON-RPC message", "JSON-RPC message"]],
		]);
	},
);

ledgerStdioStory.it(
	"a stdio tool that reports its own recovered outage writes the cause to stderr with the password masked",
	[],
	function* ({ call, close, stderrMentions }) {
		expect(yield* call("balance")).toBe("cached balance");

		yield* close();

		yield* outcomes([
			["stderr carries the cause", () => stderrMentions("postgres://<redacted>@db.internal refused the connection"), true],
			["stderr leaves out the password", () => stderrMentions(LEDGER_SECRET), false],
		]);
	},
);

ledgerStdioStory.it("a call to an unknown stdio tool is refused and writes nothing to stderr", [], function* ({ call, close, stderr }) {
	expect(yield* call("audit")).toStrictEqual({ refused: "tool not found", tool: "audit" });

	yield* close();

	expect(yield* stderr()).toBe("");
});

ledgerStdioStory.it(
	"mcpStdio keeps the error reporter the application provides beside its own stderr reporter",
	[],
	function* ({ call, close, applicationReports }) {
		yield* call("reconcile");
		yield* close();

		expect(yield* applicationReports()).toContain("returned a row the ledger cannot decode");
	},
);
