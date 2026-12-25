import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { forecastAnswers, signedIn } from "#test/notes-app/traits.ts";

const PRIVATE = "quota of account 4711";

notesApp.it("when an outside service cannot be reached, alice reads the app's own words for an outage", [signedIn("alice")], function* ({ reads }) {
	expect(yield* reads("alice", "forecast")).toBe("failed with service unavailable: Your notes are out of reach. Try again in a minute.");
});

for (const [operation, status] of [
	["forecast.today", 429],
	["forecast.today", 503],
	["forecast.radar", 503],
] as const) {
	notesApp.it(
		`when an outside service answers ${status} to ${operation}, alice's browser is sent the app's outage and nothing of that answer`,
		[signedIn("alice"), forecastAnswers(status, { error: PRIVATE })],
		function* ({ reportedErrors, sentFor }) {
			const sent = yield* sentFor("alice", operation);

			expect(sent).toContain('"error":{"_tag":"ServiceUnavailable","message":"Your notes are out of reach. Try again in a minute."}');
			expect(sent).not.toMatch(/4711|weather|127\.0\.0\.1|ApiClientError|Remote/u);
			expect(yield* reportedErrors()).toStrictEqual([]);
		},
	);
}

notesApp.it(
	"when an outside service refuses the app, alice's browser is sent an unexpected error, and the log says why and whose call it was",
	[signedIn("alice"), forecastAnswers(403, { error: PRIVATE })],
	function* ({ logMentions, rpcLogs, sentFor }) {
		const sent = yield* sentFor("alice", "forecast.today");

		expect(sent).toContain('"error":{"_tag":"InternalServerError","message":"Your notes are safe. Please try that again."');
		expect(sent).not.toMatch(/4711|weather|ApiClientError/u);
		yield* outcomes([
			["why", () => logMentions("weather failed with HTTP 403", PRIVATE), ["weather failed with HTTP 403", PRIVATE]],
			[
				"whose call",
				() => rpcLogs("forecast.today"),
				[expect.objectContaining({ annotations: expect.objectContaining({ userId: "alice" }), level: "Error", message: "RPC defect" })],
			],
		]);
	},
);
