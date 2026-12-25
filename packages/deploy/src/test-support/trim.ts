import { NodeServices } from "@effect/platform-node";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { postgresStartCommand } from "#railway/postgresStartCommand.ts";
import { runTrimShell, type TrimCheck } from "#test-support/trimShell.ts";

export const trim = storyKit({
	create: () => ({}),
	layer: NodeServices.layer,
	name: "Postgres page cache",
	stages: [],
	verbs: (_engine, story) => ({
		checkMemory: (checks: TrimCheck[]) => {
			story.tell("run the deployed shell command through the supplied memory checks");
			return runTrimShell(postgresStartCommand(), checks);
		},
	}),
});
