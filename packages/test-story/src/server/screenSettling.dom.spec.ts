import { outcomes } from "#server/outcomes.ts";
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
