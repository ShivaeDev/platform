import { Effect, FileSystem, Path } from "effect";
import { filesUnder } from "#files.ts";
import type { Installed } from "#installed.ts";
import { WEB_FOLDER } from "#projects/capacitorConfig.ts";
import { runTool } from "#runTool.ts";
import { SyncFailed } from "#SyncFailed.ts";

const COVERS_THE_SCREEN = /<meta\b[^>]*\bviewport-fit\s*=\s*cover\b[^>]*>/iu;

// Builds the page beside the application, so only files that changed reach the folder Capacitor copies.
export const buildWeb = Effect.fn("Native.buildWeb")(function* (root: string, vite: Installed) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "shivaedev-native-" }));
	yield* runTool(root, vite, "vite", ["build", "--mode", "native", "--outDir", folder, "--emptyOutDir"]);
	const files = yield* filesUnder(folder);
	const page = files.includes("index.html") ? yield* fs.readFileString(path.join(folder, "index.html")) : undefined;
	if (page === undefined) {
		return yield* new SyncFailed({ message: "The Vite build has no index.html, which is the page the phone app opens" });
	}
	if (!COVERS_THE_SCREEN.test(page)) {
		return yield* new SyncFailed({
			message:
				'index.html has to say viewport-fit=cover, or the phone reports no safe areas to the page: <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />',
		});
	}
	const contents = yield* Effect.forEach(files, (file) => Effect.map(fs.readFile(path.join(folder, file)), (content) => [file, content] as const));
	return { earlier: yield* filesUnder(path.join(root, WEB_FOLDER)), files: new Map<string, Uint8Array>(contents) };
}, Effect.scoped);
