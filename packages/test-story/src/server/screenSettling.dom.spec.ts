import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt } from "#test/attempt.ts";
import { screenApp } from "#test/screenApp.ts";

screenApp.it(
	"settling waits for the held answer, whatever the screen repaints meanwhile",
	[],
	function* ({ click, holdNews, output, repaints, settled, settling, startsSettling }) {
		const news = yield* holdNews();
		yield* click("#load");
		yield* news.waiting;
		yield* startsSettling();
		yield* repaints(20);
		yield* outcomes([
			["settling", () => settling(), "still settling"],
			["the output", () => output(), "Loading"],
		]);

		yield* news.release;

		yield* outcomes([
			["settling", () => settled(), "succeeded"],
			["the output", () => output(), "Today's news"],
		]);
	},
);

screenApp.it("a driver without a pending signal refuses to settle at once", [], function* ({ withoutPending }) {
	expect(yield* attempt(withoutPending.settle({ timeoutMs: 60_000 }))).toBe(
		[
			"failed with MissingScreenPending: Cannot settle the screen without a completion signal.",
			"help: Supply pending, activity or transport that stays busy until the resulting screen work is ready to render.",
		].join("\n"),
	);
});
