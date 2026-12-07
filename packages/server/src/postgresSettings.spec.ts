import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { developmentPort, forwardedPort, postgresSettings, railwayReplica, refusedSetting } from "#test/postgres-settings/story.ts";

postgresSettings.it(
	"with RAILWAY_REPLICA_ID off port 55432, startup sends the declared setting to PostgreSQL, warns that it was refused and still starts",
	[refusedSetting, railwayReplica, forwardedPort],
	function* ({ liveSetting, recordedSettingWarnings, start }) {
		const before = yield* liveSetting("log_min_duration_sample");

		const answer = yield* start();

		yield* outcomes([
			["query after startup", () => Effect.succeed(answer), [{ answer: 1 }]],
			[
				"recorded setting warnings",
				() => recordedSettingWarnings(),
				[{ live: `${before?.setting} ms`, message: "Could not apply PostgreSQL setting", setting: "log_min_duration_sample", wanted: "-5" }],
			],
		]);
	},
);

postgresSettings.it(
	"without RAILWAY_REPLICA_ID, startup off port 55432 leaves the declared setting untried",
	[refusedSetting, forwardedPort],
	function* ({ recordedSettingWarnings, start }) {
		yield* start();

		expect(yield* recordedSettingWarnings()).toStrictEqual([]);
	},
);

postgresSettings.it(
	"with RAILWAY_REPLICA_ID on port 55432, startup leaves the declared setting untried",
	[refusedSetting, railwayReplica, developmentPort],
	function* ({ recordedSettingWarnings, start }) {
		yield* start();

		expect(yield* recordedSettingWarnings()).toStrictEqual([]);
	},
);
