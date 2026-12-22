import { outcomes } from "#server/outcomes.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"the shell reruns a quoted path and a title with spaces, quotes and metacharacters",
	[],
	function* ({ outcome, rerun, results, runStory }) {
		const title = 'Mill Story: the miller\'s "rye" costs $5 (today) [lot 1] \\ `printf changed`';

		yield* runStory("quotedStories", title);
		const original = yield* outcome();

		yield* rerun();

		yield* outcomes([
			["rerun failure", () => outcome(), original],
			["selected stories", () => results(), [`${title}: failed`, 'Mill Story: the miller\'s "rye" costs $5 today lot 1: skipped']],
		]);
	},
);
