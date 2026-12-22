import * as NodeServices from "@effect/platform-node/NodeServices";
import { Context, Effect, Layer } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notes } from "#test/notes.ts";
import { choose, firstSync, newApp, type PhoneProjects } from "#test/projectApp.ts";
import { projectReadings } from "#test/projectReadings.ts";

class SyncedApp extends Context.Service<SyncedApp, PhoneProjects>()("@shivaedev/native/test-support/SyncedApp") {}

// Capacitor takes most of a second to write both projects, so the stories of a file read those of one sync.
const project = Layer.effect(
	SyncedApp,
	Effect.gen(function* () {
		const engine = yield* newApp();
		yield* choose(engine, { ...notes.app, association: notes.association, parts: notes.parts });
		yield* firstSync(engine);
		return engine;
	}),
);

export const everyPart = storyKit({
	*create() {
		return yield* SyncedApp;
	},
	inspect: ({ root }) => ({ root }),
	layer: project.pipe(Layer.provideMerge(NodeServices.layer)),
	name: "phone projects of a notes app with every part",
	stages: [],
	verbs: (engine) => projectReadings(engine),
});
