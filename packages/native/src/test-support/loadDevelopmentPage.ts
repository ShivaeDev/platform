import { runInThisContext } from "node:vm";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path } from "effect";
import { PAGE_HOST } from "#pageHost.ts";
import { notes } from "#test/notes.ts";
import { putStandInVite, writeNotesApp } from "#test/notesApp.ts";
import { runCommandLine } from "#test/runCommandLine.ts";

const PAGE = "dist-native/page";

// Loads the page that sync writes for the host up to its own module, as a browser does: scripts run in their order and modules after them.
export const loadDevelopmentPage = Effect.fn("NativeStory.loadDevelopmentPage")(function* (host: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-page-" }));
	yield* putStandInVite(root);
	yield* writeNotesApp(root, notes.app);
	const printed = yield* runCommandLine(root, ["sync", "ios", "--host", host]);
	if (typeof printed === "string") {
		return yield* Effect.die(new Error(printed));
	}
	const page = new DOMParser().parseFromString(yield* fs.readFileString(path.join(root, PAGE, "index.html")), "text/html");
	const scripts = [...page.querySelectorAll("script")];
	const beforeModule = scripts.slice(
		0,
		scripts.findIndex(({ type }) => type === "module"),
	);
	yield* Effect.addFinalizer(() => Effect.sync(() => Reflect.deleteProperty(globalThis, PAGE_HOST)));
	for (const script of beforeModule) {
		runInThisContext(yield* fs.readFileString(path.join(root, PAGE, script.getAttribute("src") ?? "")));
	}
}, Effect.provide(NodeServices.layer));
