import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Layer, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { DeclarationFiles } from "@shivaedev/quality/declaration-files/service.ts";
import { unusedCode } from "@shivaedev/quality/rules/unusedCode.ts";
import { type RuleEngine, ruleChecks } from "@shivaedev/quality/testing/ruleChecks.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { filesUnder } from "#files.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";
import { PART_PLUGINS, writePackages } from "#test/notesApp.ts";
import { partsNamed } from "#test/partsNamed.ts";
import { writeStartedApp } from "#test/writeStartedApp.ts";

// Text that only the code of Capacitor, its plugins and the parts holds, so one of them in a file means that code is in it.
const PHONE_CODE = [
	"androidBridge",
	"AppUpdateWeb",
	"Capacitor",
	"CapacitorUpdater",
	"Haptics",
	"itunes.apple.com",
	"NativeNavigation",
	"NativePush",
	"native-update+jwt",
	"PushNotifications",
	"SecureStorage",
	"SystemBars",
];

interface NotesBundle {
	app: NativeApp;
	readonly root: string;
}

export const webBundle = storyKit({
	after: { application: ({ app, root }) => writeStartedApp(root, app) },
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-bundle-" }));
		const engine: NotesBundle = { app: notes.app, root };
		return engine;
	},
	inspect: ({ root }) => ({ root }),
	layer: Layer.merge(NodeServices.layer, DeclarationFiles.layer),
	name: "bundle of the notes app",
	stages: ["application", "started"],
	verbs: ({ root }, story) => ({
		builds: Effect.fn("NativeStory.builds")(function* (mode: "native" | "production") {
			story.tell(`the application runs vite build --mode ${mode}`);
			const path = yield* Path.Path;
			const vite = path.join(root, "node_modules/vite/bin/vite.js");
			const { exitCode, stderr } = yield* runCommand("node", [vite, "build", "--mode", mode, "--outDir", mode], { cwd: root, extendEnv: true });
			return exitCode === 0 ? "built" : stderr;
		}),
		// Every file of the build that holds the text, whichever chunk Vite put it in.
		filesWith: Effect.fn("NativeStory.filesWith")(function* (mode: "native" | "production", text: string) {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const files = yield* filesUnder(path.join(root, mode));
			const held = yield* Effect.filter(files, (file) =>
				Effect.map(fs.readFileString(path.join(root, mode, file)), (content) => content.includes(text)),
			);
			return held.length;
		}),
		phoneCode: Effect.fn("NativeStory.phoneCode")(function* (mode: "native" | "production") {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const files = yield* filesUnder(path.join(root, mode));
			const contents = yield* Effect.forEach(files, (file) => fs.readFileString(path.join(root, mode, file)));
			return PHONE_CODE.filter((name) => contents.some((content) => content.includes(name)));
		}),
		unusedPackages: Effect.fn("NativeStory.unusedPackages")(function* () {
			const engine: RuleEngine = { answer: undefined, failure: undefined, findings: undefined, root };
			const findings = yield* ruleChecks(engine, story.tell).check(unusedCode);
			return findings.map(({ subject }) => subject).filter((subject) => subject?.includes("ependencies:"));
		}),
	}),
});

export function withParts(...names: readonly PartName[]) {
	return webBundle.trait("application", `the application declares and starts ${names.join(" and ")}`, (engine) => {
		engine.app = { ...notes.app, parts: partsNamed(names) };
	});
}

export function listsPluginOf(name: PartName) {
	return webBundle.trait("started", `the application lists ${PART_PLUGINS[name]} and never uses its part`, ({ app, root }) =>
		writePackages(root, { ...app, parts: { ...app.parts, ...partsNamed([name]) } }),
	);
}
