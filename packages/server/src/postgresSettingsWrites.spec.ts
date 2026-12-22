import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { declares, replicaOnCluster, settingsCluster } from "#test/postgres-settings/clusterStory.ts";

settingsCluster.it(
	"startup writes a differing setting before the first migration runs and reloads it into the live database",
	[replicaOnCluster, declares("checkpoint_timeout", "10min")],
	function* ({ liveSetting, liveSettingChangedFrom, recordedSettingWarnings, settingsFileAtFirstMigration, start }) {
		const before = yield* liveSetting("checkpoint_timeout");

		yield* start();

		yield* outcomes([
			["settings file at the first migration", () => settingsFileAtFirstMigration(), [{ name: "checkpoint_timeout", setting: "10min" }]],
			["live checkpoint_timeout after the reload", () => liveSettingChangedFrom("checkpoint_timeout", before), "600 s"],
			["recorded setting warnings", () => recordedSettingWarnings(), []],
		]);
	},
);

settingsCluster.it(
	"startup leaves settings alone whose live value is the declared one in another spelling",
	[
		replicaOnCluster,
		declares("checkpoint_timeout", "300"),
		declares("deadlock_timeout", "1s"),
		declares("work_mem", "4MB"),
		declares("shared_buffers", "128MB"),
		declares("checkpoint_completion_target", "0.90"),
		declares("jit", "true"),
		declares("log_min_duration_statement", "250ms"),
	],
	function* ({ liveSetting, start, writtenSystemSettings }) {
		yield* start();

		yield* outcomes([
			["checkpoint_timeout", () => liveSetting("checkpoint_timeout"), "300 s"],
			["deadlock_timeout", () => liveSetting("deadlock_timeout"), "1000 ms"],
			["work_mem", () => liveSetting("work_mem"), "4096 kB"],
			["shared_buffers", () => liveSetting("shared_buffers"), "16384 8kB"],
			["checkpoint_completion_target", () => liveSetting("checkpoint_completion_target"), "0.9"],
			["jit", () => liveSetting("jit"), "on"],
			["written system settings", () => writtenSystemSettings(), [{ name: "log_min_duration_statement", setting: "250ms" }]],
		]);
	},
);

settingsCluster.it(
	"startup writes a setting that needs a restart, logs it as pending and leaves the live value",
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
