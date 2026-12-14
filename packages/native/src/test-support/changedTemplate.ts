import { Effect, FileSystem, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { writeFiles } from "#test/notesApp.ts";

export interface TemplateChange {
	readonly archive: "android-template.tar.gz" | "ios-spm-template.tar.gz";
	// The file's new text, or undefined when the new version has no such file.
	readonly change: (text: string) => string | undefined;
	readonly file: string;
}

// Puts a copy of the installed Capacitor with one changed template file in place of it.
export const changedTemplate = Effect.fn("NativeStory.changedTemplate")(function* (root: string, { archive, change, file }: TemplateChange) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const link = path.join(root, "node_modules/@capacitor/cli");
	const installed = yield* fs.realPath(link);
	yield* fs.remove(link);
	yield* fs.makeDirectory(path.join(link, "assets"), { recursive: true });
	for (const name of ["android-template.tar.gz", "ios-spm-template.tar.gz"]) {
		yield* fs.copyFile(path.join(installed, "assets", name), path.join(link, "assets", name));
	}
	const manifest = (yield* fs.readFileString(path.join(installed, "package.json"))).replace(/"version": "[^"]+"/u, '"version": "9.0.0"');
	yield* writeFiles(link, { "package.json": manifest });
	const unpacked = yield* fs.makeTempDirectoryScoped({ prefix: "native-story-template-" });
	yield* commandOutput("tar", ["-xzf", path.join(link, "assets", archive), "-C", unpacked]);
	const target = path.join(unpacked, file);
	const text = change((yield* fs.exists(target)) ? yield* fs.readFileString(target) : "");
	yield* text === undefined ? fs.remove(target) : writeFiles(unpacked, { [file]: text });
	yield* commandOutput("tar", ["-czf", path.join(link, "assets", archive), "-C", unpacked, "."]);
});
