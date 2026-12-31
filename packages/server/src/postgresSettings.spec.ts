import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { declares, onRailway, settingsCluster } from "#test/postgres-settings/clusterStory.ts";

settingsCluster.it(
	"before its first migration an app writes the declared PostgreSQL settings that differ from the live ones, names the one that waits for a restart, and starts although one is refused",
	[
		onRailway,
		declares({
			"checkpoint_completion_target": "0.9",
			"checkpoint_timeout": "300",
			"deadlock_timeout": "1s",
			"jit": "on",
			"log_min_duration_sample": "-5",
			"log_min_duration_statement": "250ms",
			"max_connections": "50",
			"shared_buffers": "128MB",
			"work_mem": "4MB",
		}),
	],
	function* ({ liveSetting, liveSettingChangedFrom, logs, settingsFileAtFirstMigration, start, writtenSystemSettings }) {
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
			["the live setting that needs no restart", () => liveSettingChangedFrom("log_min_duration_statement", before), "250ms"],
			["the live setting that does", () => liveSetting("max_connections"), connections],
			[
				"the warnings",
				() => logs({ level: "Warn" }),
				[
					{ details: { live: "-1", setting: "log_min_duration_sample", wanted: "-5" }, message: "Could not apply PostgreSQL setting" },
					{ details: { setting: "max_connections", wanted: "50" }, message: "PostgreSQL setting pending restart" },
				],
			],
		]);
	},
);

settingsCluster.it(
	"an app writes no PostgreSQL setting on a developer's machine",
	[declares({ "jit": "off" })],
	function* ({ start, writtenSystemSettings }) {
		yield* start();

		expect(yield* writtenSystemSettings()).toStrictEqual([]);
	},
);

settingsCluster.it(
	"an app writes no PostgreSQL setting to the development server, even in a shell with Railway's variables",
	[onRailway, declares({ "jit": "off" })],
	function* ({ start, writtenSystemSettings }) {
		yield* start(55_432);

		expect(yield* writtenSystemSettings()).toStrictEqual([]);
	},
);
