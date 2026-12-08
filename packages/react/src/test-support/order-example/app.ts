import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { createApplication } from "#test/order-example/applicationEngine.ts";
import { orderDatabase, testDatabase } from "#test/order-example/postgres.ts";
import { orderVerbs } from "#test/order-example/verbs.ts";

export const app = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const engine = yield* createApplication;
		window.location.href = engine.url;
		return engine;
	},
	inspect: (engine) => ({
		changes: engine.changes,
		orders: [...engine.orders],
		screens: Object.fromEntries([...engine.screens].map(([name, screen]) => [name, screen.container.textContent])),
	}),
	layer: orderDatabase,
	name: "orders",
	runIf: testDatabase,
	stages: ["orders", "screen"],
	verbs: (engine, story) => orderVerbs(engine, story.tell),
});
