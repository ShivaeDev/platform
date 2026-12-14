import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Console, Effect, FileSystem, Path } from "effect";
import { notes } from "#test/notes.ts";
import { writeStartedApp } from "#test/writeStartedApp.ts";

const APPS = {
	everything: {
		...notes.app,
		appScheme: true,
		association: { ...notes.association, links: ["/join/*", "/reset-password"] },
		background: "#f6f8fa",
		id: "com.example.Notes",
		name: "Tom & Ana's Notes",
		parts: { haptics: true, storeUpdates: true },
	},
	required: notes.app,
} as const;

// Writes two applications for a real Gradle and Xcode to compile: one declares only what it has to and no parts, one everything it can and both parts.
const main = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* path.fromFileUrl(new URL("../../.compile", import.meta.url));
	yield* fs.remove(folder, { force: true, recursive: true });
	for (const [name, app] of Object.entries(APPS)) {
		yield* writeStartedApp(path.join(folder, name), app);
		yield* Console.log(path.join(folder, name));
	}
});

NodeRuntime.runMain(main.pipe(Effect.provide(NodeServices.layer)));
