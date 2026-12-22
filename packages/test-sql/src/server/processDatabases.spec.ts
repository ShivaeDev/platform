import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { firstDeployment, storyDatabases } from "#test/storyDatabases.ts";

storyDatabases.it(
	"in a first deployment the app finds no tables when it starts, and the story can still open a migrated clone",
	[firstDeployment],
	function* ({ tablesAtAppStart, tablesInMigratedClone }) {
		yield* outcomes([
			["tables at the app's start", () => tablesAtAppStart(), []],
			["tables in a migrated clone", () => tablesInMigratedClone(), ["effect_sql_migrations", "items"]],
		]);
	},
);

storyDatabases.it(
	"100 story days pass without waking the clone's pool once, and the clone still answers",
	[],
	function* ({ hundredDaysPass, items, storyTime, timersOnStoryClock }) {
		const start = yield* storyTime();
		const timers = yield* timersOnStoryClock();

		yield* hundredDaysPass();

		yield* outcomes([
			["items", () => items(), ["seed"]],
			["story time", () => storyTime(), start + 100 * 24 * 60 * 60 * 1000],
			["timers on the story's clock", () => timersOnStoryClock(), timers],
		]);
	},
);
