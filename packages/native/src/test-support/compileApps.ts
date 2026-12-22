import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Console, Effect, FileSystem, Path } from "effect";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { writeStartedApp } from "#test/writeStartedApp.ts";

const APPS = {
	everything: {
		...notes.app,
		appScheme: true,
		association: { ...notes.association, links: ["/join/*", "/reset-password"] },
		background: "#f6f8fa",
		id: "com.example.Notes",
		ios: notes.ios,
		name: "Tom & Ana's Notes",
		parts: notes.parts,
	},
	required: notes.app,
} as const;

// Writes two applications for a real Gradle and Xcode to compile: one declares only what it has to and no parts, one everything it can and every part.
// Firebase's settings for the second go where the variable that sync reads names them.
const main = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* path.fromFileUrl(new URL("../../.compile", import.meta.url));
	yield* fs.remove(folder, { force: true, recursive: true });
	yield* fs.writeFileString(yield* Config.String("GOOGLE_SERVICES_FILE"), googleServicesFor(APPS.everything.id));
	for (const [name, app] of Object.entries(APPS)) {
		yield* writeStartedApp(path.join(folder, name), app);
		yield* Console.log(path.join(folder, name));
	}
});

NodeRuntime.runMain(main.pipe(Effect.provide(NodeServices.layer)));
