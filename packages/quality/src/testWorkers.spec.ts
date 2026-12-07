import { vitestProjectsStory } from "#test/vitestProjectsStory.ts";
import { assertThat } from "#testing/assertThat.ts";

vitestProjectsStory.it(
	"by default the worker count matches an 80-connection budget at 14 connections per worker",
	[],
	function* ({ configuredWorkers }) {
		const defaults = yield* configuredWorkers({});

		yield* assertThat(defaults, (actual) => actual.toBe(Math.floor(80 / 14)));
	},
);

vitestProjectsStory.it(
	"the worker count is the connection budget divided by connections per worker, rounded down, whatever the CPU count",
	[],
	function* ({ configuredWorkers }) {
		const connectionBudget = 261;
		const connectionsPerWorker = 2;

		const workers = yield* configuredWorkers({ connectionBudget, connectionsPerWorker });

		yield* assertThat(workers, (actual) => actual.toBe(Math.floor(connectionBudget / connectionsPerWorker)));
	},
);

vitestProjectsStory.it(
	"a budget smaller than one worker's connections still runs the single worker a budget of exactly one worker runs",
	[],
	function* ({ configuredWorkers }) {
		const connectionsPerWorker = 14;
		const oneWorker = yield* configuredWorkers({ connectionBudget: connectionsPerWorker, connectionsPerWorker });

		const workers = yield* configuredWorkers({ connectionBudget: connectionsPerWorker - 4, connectionsPerWorker });

		yield* assertThat(workers, (actual) => actual.toBe(oneWorker));
	},
);

vitestProjectsStory.it("an explicit maxWorkers takes precedence over the connection budget", [], function* ({ configuredWorkers }) {
	const maxWorkers = 4;

	const workers = yield* configuredWorkers({ connectionBudget: 84, connectionsPerWorker: 14, maxWorkers });

	yield* assertThat(workers, (actual) => actual.toBe(maxWorkers));
});

for (const [option, value] of [
	["connectionBudget", 0],
	["connectionsPerWorker", 1.5],
	["maxWorkers", -1],
] as const) {
	vitestProjectsStory.it(`a ${option} of ${value} is rejected as not a positive safe integer`, [], function* ({ configuredWorkers }) {
		const workers = yield* configuredWorkers({ [option]: value });

		yield* assertThat(workers, (actual) => actual.toBe(`rejected: ${option} must be a positive safe integer`));
	});
}
