import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { declares, replicaOnCluster, settingsCluster } from "#test/postgres-settings/clusterStory.ts";

settingsCluster.it(
	"startup writes a differing declared setting with ALTER SYSTEM, reloads the configuration so the live value changes, and logs no pending restart",
	[replicaOnCluster, declares("checkpoint_timeout", "10min")],
	function* ({ liveSetting, liveSettingChangedFrom, recordedSettingWarnings, start, writtenSystemSettings }) {
		const before = yield* liveSetting("checkpoint_timeout");
		expect(before).toBe("300 s");

		yield* start();

		yield* outcomes([
			["written system settings", () => writtenSystemSettings(), [{ name: "checkpoint_timeout", setting: "10min" }]],
			["live checkpoint_timeout after the reload", () => liveSettingChangedFrom("checkpoint_timeout", before), "600 s"],
			["recorded setting warnings", () => recordedSettingWarnings(), []],
		]);
	},
);

for (const { name, declared, live } of [
	{ declared: "300", live: "300 s", name: "checkpoint_timeout" },
	{ declared: "1s", live: "1000 ms", name: "deadlock_timeout" },
	{ declared: "4MB", live: "4096 kB", name: "work_mem" },
	{ declared: "128MB", live: "16384 8kB", name: "shared_buffers" },
	{ declared: "0.90", live: "0.9", name: "checkpoint_completion_target" },
	{ declared: "true", live: "on", name: "jit" },
]) {
	settingsCluster.it(
		`startup writes only the differing log_min_duration_statement when the declared ${name} = ${declared} equals the live ${live}`,
		[replicaOnCluster, declares(name, declared), declares("log_min_duration_statement", "250ms")],
		function* ({ liveSetting, start, writtenSystemSettings }) {
			expect(yield* liveSetting(name)).toBe(live);

			yield* start();

			expect(yield* writtenSystemSettings()).toStrictEqual([{ name: "log_min_duration_statement", setting: "250ms" }]);
		},
	);
}

settingsCluster.it(
	"startup writes a declared max_connections, logs it as pending restart and leaves the live value until PostgreSQL restarts",
	[replicaOnCluster, declares("max_connections", "50")],
	function* ({ liveSetting, recordedSettingWarnings, start, writtenSystemSettings }) {
		const before = yield* liveSetting("max_connections");

		yield* start();

		yield* outcomes([
			["written system settings", () => writtenSystemSettings(), [{ name: "max_connections", setting: "50" }]],
			[
				"recorded setting warnings",
				() => recordedSettingWarnings(),
				[{ message: "PostgreSQL setting pending restart", setting: "max_connections", wanted: "50" }],
			],
			["live max_connections", () => liveSetting("max_connections"), before],
		]);
	},
);

settingsCluster.it(
	"startup writes the declared setting before the app's first migration runs",
	[replicaOnCluster, declares("checkpoint_timeout", "10min")],
	function* ({ settingsFileAtFirstMigration, start }) {
		yield* start();

		expect(yield* settingsFileAtFirstMigration()).toStrictEqual([{ name: "checkpoint_timeout", setting: "10min" }]);
	},
);
