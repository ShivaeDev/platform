import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { declares, onRailway, settingsCluster } from "#test/postgres-settings/clusterStory.ts";

settingsCluster.it(
	"before its first migration an app writes the declared PostgreSQL settings that differ from the live ones however they are spelled, and names the one that waits for a restart",
	[
		onRailway,
		declares({
			"checkpoint_completion_target": "0.90",
			"checkpoint_timeout": "300",
			"deadlock_timeout": "1s",
			"jit": "true",
			"log_min_duration_statement": "250ms",
			"max_connections": "50",
			"shared_buffers": "128MB",
			"work_mem": "4MB",
		}),
	],
	function* ({ liveSetting, liveSettingChangedFrom, recordedSettingWarnings, settingsFileAtFirstMigration, start, writtenSystemSettings }) {
		const before = yield* liveSetting("log_min_duration_statement");
		const connections = yield* liveSetting("max_connections");
		const written = [
			{ name: "log_min_duration_statement", setting: "250ms" },
			{ name: "max_connections", setting: "50" },
		];

		yield* start();

		yield* outcomes([
			["the settings written at the first migration", () => settingsFileAtFirstMigration(), written],
			["the settings written in the end", () => writtenSystemSettings(), written],
			["the live setting that needs no restart", () => liveSettingChangedFrom("log_min_duration_statement", before), "250 ms"],
			["the live setting that does", () => liveSetting("max_connections"), connections],
			[
				"the warnings",
				() => recordedSettingWarnings(),
				[{ message: "PostgreSQL setting pending restart", setting: "max_connections", wanted: "50" }],
			],
		]);
	},
);
