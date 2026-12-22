import { timeoutApp } from "#test/timeoutApp.ts";

timeoutApp.it(
	"hangs past its timeout",
	[],
	function* ({ hang }) {
		yield* hang();
	},
	5000,
);

timeoutApp.it("starts after the hanging story", [], function* ({ previousStory }, context) {
	context.task.meta.previousStory = yield* previousStory();
});
