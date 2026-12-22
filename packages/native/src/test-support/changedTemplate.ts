import { Effect, FileSystem, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { writeFiles } from "#test/notesApp.ts";

export interface TemplateChange {
	readonly adds: string;
	readonly edits: string;
	readonly loses: string;
}

const ARCHIVE = "android-template.tar.gz";

// Puts a copy of the installed Capacitor in place of it, whose Android template has one file more, one other text and one file less.
export const changedTemplate = Effect.fn("NativeStory.changedTemplate")(function* (root: string, { adds, edits, loses }: TemplateChange) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const link = path.join(root, "node_modules/@capacitor/cli");
	const installed = yield* fs.realPath(link);
	yield* fs.remove(link);
	yield* fs.makeDirectory(path.join(link, "assets"), { recursive: true });
	const manifest = (yield* fs.readFileString(path.join(installed, "package.json"))).replace(/"version": "[^"]+"/u, '"version": "9.0.0"');
	yield* writeFiles(link, { "package.json": manifest });
	const unpacked = yield* fs.makeTempDirectoryScoped({ prefix: "native-story-template-" });
	yield* commandOutput("tar", ["-xzf", path.join(installed, "assets", ARCHIVE), "-C", unpacked]);
	yield* fs.remove(path.join(unpacked, loses));
	yield* writeFiles(unpacked, { [adds]: "", [edits]: "" });
	yield* commandOutput("tar", ["-czf", path.join(link, "assets", ARCHIVE), "-C", unpacked, "."]);
});
