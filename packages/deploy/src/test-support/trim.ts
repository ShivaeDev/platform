import { NodeServices } from "@effect/platform-node";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { configurePostgres } from "#railway/configurePostgres.ts";
import { runTrimShell, type TrimCheck } from "#test-support/trimShell.ts";

export const trim = storyKit({
	create: () => ({}),
	layer: NodeServices.layer,
	name: "Postgres page cache",
	stages: [],
	verbs: (_engine, story) => ({
		checkMemory: (checks: TrimCheck[]) => {
			story.tell("run the deployed shell command through the supplied memory checks");
			const database = configurePostgres("Postgres", { limits: { cpu: 1, memoryBytes: 536_870_912 } });
			return runTrimShell(database.deploy?.startCommand ?? "", checks);
		},
	}),
});
