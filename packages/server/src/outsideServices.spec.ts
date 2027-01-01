import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { forecastAnswers, signedIn } from "#test/notes-app/traits.ts";

const PRIVATE = "quota of account north";

notesApp.it("when an outside service cannot be reached, alice reads the app's own words for an outage", [signedIn("alice")], function* ({ reads }) {
	expect(yield* reads("alice", "forecast")).toBe("failed with service unavailable: Your notes are out of reach. Try again in a minute.");
});

for (const [operation, status] of [
	["forecast.today", 429],
	["forecast.radar", 503],
] as const) {
	notesApp.it(
		`when an outside service answers ${status} to ${operation}, alice's browser is sent the app's outage and nothing of that answer`,
		[signedIn("alice"), forecastAnswers(status, { error: PRIVATE })],
		function* ({ callsTogether, logs }) {
			const { body: sent } = yield* callsTogether([{ tag: operation }], "alice");

			expect(sent).toContain('"error":{"_tag":"ServiceUnavailable","message":"Your notes are out of reach. Try again in a minute."}');
			expect(sent).not.toMatch(/north|weather|127\.0\.0\.1|ApiClientError|Remote/u);
			expect(yield* logs({ level: "Error" })).toStrictEqual([]);
		},
	);
}

notesApp.it(
	"when an outside service refuses the app, alice's browser is sent an unexpected error and its number, and the log says under that number why and whose call it was",
	[signedIn("alice"), forecastAnswers(403, { error: PRIVATE })],
	function* ({ callsTogether, logs, saidIn }) {
		const { body: sent } = yield* callsTogether([{ tag: "forecast.today" }], "alice");

		expect(sent).toContain('"error":{"_tag":"InternalServerError","message":"Your notes are safe. Please try that again."');
		expect(sent).not.toMatch(/north|weather|ApiClientError/u);
		const number = /"requestId":"(?<number>[0-9a-f]{32})"/u.exec(sent)?.groups?.number;
		yield* outcomes([
			["why", () => saidIn("weather failed with HTTP 403", PRIVATE), ["log"]],
			[
				"whose call",
				() => logs({ level: "Error", method: "forecast.today" }),
				[{ annotations: { requestId: number, userId: "alice" }, message: expect.stringMatching(/^RPC defect/u) }],
			],
		]);
	},
);
