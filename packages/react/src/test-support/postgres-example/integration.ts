import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { orderDatabase, testDatabase } from "#test/order-example/postgres.ts";
import { createLiveEngine } from "#test/postgres-example/liveEngine.ts";
import { liveVerbs } from "#test/postgres-example/liveVerbs.ts";

export const integration = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => createLiveEngine,
	inspect: (engine) => ({
		delivered: engine.server.delivered,
		publications: engine.server.publications,
		reads: engine.server.reads,
	}),
	layer: orderDatabase,
	name: "composed orders",
	runIf: testDatabase,
	stages: ["commit", "editors"],
	verbs: (engine, story) => liveVerbs(engine, story.tell),
});
