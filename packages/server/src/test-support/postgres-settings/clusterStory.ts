import { Effect } from "effect";
import { appBinariesInstalled, appServices } from "@shivaedev/local-postgres/test-support/appBinaries.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clusterEngine } from "#test/postgres-settings/clusterEngine.ts";
import { settingWarnings } from "#test/postgres-settings/warnings.ts";

export const settingsCluster = storyKit({
	create: clusterEngine,
	inspect: (engine) => engine.state,
	layer: appServices,
	name: "PostgreSQL settings on a disposable cluster",
	runIf: appBinariesInstalled,
	stages: ["configured"],
	verbs: (engine, story) => ({
		liveSetting: (name: string) => engine.liveSetting(name),
		// PostgreSQL applies a reload in each backend on its own schedule and announces nothing, so the readout waits on the catalog.
		liveSettingChangedFrom: (name: string, before: string | undefined) =>
			observeUntil(engine.liveSetting(name), (live) => live !== before, `live ${name} to change from ${before}`),
		recordedSettingWarnings: () => Effect.sync(() => settingWarnings(engine.recorder.logs)),
		settingsFileAtFirstMigration: () => Effect.succeed(engine.state.settingsFileAtFirstMigration),
		start: () => {
			story.tell("the app builds its database on the cluster and runs its startup migration");
			return engine.start();
		},
		writtenSystemSettings: () => engine.writtenSettings(),
	}),
});

export const replicaOnCluster = settingsCluster.trait(
	"configured",
	"Railway supplies RAILWAY_REPLICA_ID and the app reaches its own cluster over a private Unix socket",
	(engine) => {
		engine.state.env = { ...engine.state.env, "RAILWAY_REPLICA_ID": "replica-1" };
	},
);

export function declares(name: string, value: string) {
	return settingsCluster.trait("configured", `the app declares ${name} = ${value}`, (engine) => {
		engine.state.settings = { ...engine.state.settings, [name]: value };
	});
}
