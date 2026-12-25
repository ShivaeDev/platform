import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clusterEngine } from "#test/postgres-settings/clusterEngine.ts";
import { clusterPrograms } from "#test/postgres-settings/ownCluster.ts";
import { settingWarnings } from "#test/postgres-settings/warnings.ts";

export const settingsCluster = storyKit({
	create: clusterEngine,
	inspect: (engine) => engine.state,
	layer: NodeServices.layer,
	name: "PostgreSQL settings on a disposable cluster",
	runIf: clusterPrograms,
	stages: ["configured"],
	verbs: (engine, story) => ({
		liveSetting: (name: string) => engine.liveSetting(name),
		// PostgreSQL applies a reload in each backend on its own schedule and announces nothing, so the readout waits on the catalog.
		liveSettingChangedFrom: (name: string, before: string | undefined) =>
			observeUntil(engine.liveSetting(name), (live) => live !== before, `live ${name} to change from ${before}`),
		recordedSettingWarnings: () => Effect.sync(() => settingWarnings(engine.recorder.logs)),
		settingsFileAtFirstMigration: () => Effect.succeed(engine.state.settingsFileAtFirstMigration),
		start: (port = 5432) => {
			story.tell(`the app builds its database on port ${port} of the cluster and runs its startup migration`);
			return engine.start(port);
		},
		writtenSystemSettings: () => engine.writtenSettings(),
	}),
});

export const onRailway = settingsCluster.trait("configured", "the app runs on Railway with a cluster of its own", (engine) => {
	engine.state.env = { "RAILWAY_REPLICA_ID": "replica-1" };
});

export function declares(settings: Readonly<Record<string, string>>) {
	return settingsCluster.trait("configured", `the app declares ${JSON.stringify(settings)}`, (engine) => {
		engine.state.settings = settings;
	});
}
