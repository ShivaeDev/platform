import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path } from "effect";
import { commandOutput, startCommand } from "@shivaedev/command/runCommand.ts";
import { writeFiles } from "#test/notesApp.ts";
import { serveWorld } from "#test/release/serveWorld.ts";
import type { World } from "#test/release/World.ts";

const FAKE = ["codesign", "plutil", "security", "xcodebuild", "xcrun"];
const FAKE_JAVA = ["jarsigner", "java", "keytool"];
// The only real programs the command finds, so no story reaches the Keychain, the certificates or the Xcode of the computer it runs on.
const REAL = ["basename", "cat", "dirname", "env", "expr", "git", "gzip", "ls", "node", "sed", "sh", "tar", "tr", "uname", "unzip", "xargs"];

const writeTools = Effect.fn("ReleaseStory.writeTools")(function* (folder: string, url: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const found = (yield* commandOutput("which", REAL, { extendEnv: true })).trim().split("\n");
	const node = found[REAL.indexOf("node")];
	const script = fileURLToPath(import.meta.resolve("#test/release/fakeTool.ts"));
	for (const [place, names] of [
		["bin", FAKE],
		["java/bin", FAKE_JAVA],
	] as const) {
		for (const name of names) {
			yield* writeFiles(folder, {
				[path.join(place, name)]: `#!/bin/sh\nexec "${node}" "${script}" ${url} "$ANDROID_UPLOAD_PASSWORD" "$TMPDIR" ${name} "$@"\n`,
			});
			yield* fs.chmod(path.join(folder, place, name), 0o755);
		}
	}
	for (const file of found) {
		yield* fs.symlink(file, path.join(folder, "bin", path.basename(file)));
	}
});

// Starts the program as a shell does, with a real process for each program that it runs and real requests to the stores.
export const startRelease = Effect.fn("ReleaseStory.startRelease")(function* (world: World, args: readonly string[]) {
	const { environment, folder, root } = world;
	const path = yield* Path.Path;
	const url = yield* serveWorld(world);
	yield* writeTools(folder, url);
	const cli = path.join(import.meta.dirname, "../../../tooling/source.ts");
	const stores = `${import.meta.resolve("#test/release/fakeStores.ts")}?world=${url}`;
	return yield* startCommand(path.join(folder, "bin/node"), ["--conditions=@shivaedev/source", "--import", stores, cli, ...args], {
		cwd: root,
		env: {
			...Object.fromEntries(environment),
			// Vite would fill the folder for temporary files with Node's.
			"NODE_DISABLE_COMPILE_CACHE": "1",
			"PATH": path.join(folder, "bin"),
			"TMPDIR": path.join(folder, "temporary"),
		},
	});
});
