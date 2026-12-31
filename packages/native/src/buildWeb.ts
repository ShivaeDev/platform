import { Effect, FileSystem, Path } from "effect";
import { SIGNING_KEY } from "#feed/signingKey.ts";
import { filesUnder } from "#files.ts";
import type { Installed } from "#installed.ts";
import { pageHostScript } from "#pageHost.ts";
import { phoneViewport } from "#phoneViewport.ts";
import { PAGE_FOLDER } from "#projects/capacitorConfig.ts";
import { runTool } from "#runTool.ts";
import { SyncFailed } from "#SyncFailed.ts";

const HOST_SCRIPT = "shivaedev-native-host.js";

const COVERS_THE_SCREEN = /<meta\b[^>]*\bviewport-fit\s*=\s*cover\b[^>]*>/iu;

// Builds the page beside the application, so only files that changed reach the folder Capacitor copies. A host is the one on this computer
// that a development build talks to, and the page learns it before its own code runs.
export const buildWeb = Effect.fn("Native.buildWeb")(function* (root: string, vite: Installed, host: string | undefined) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "shivaedev-native-" }));
	// The plugins of the page's build need no signing key, so none of them can leak it.
	yield* runTool(root, vite, "vite", ["build", "--mode", "native", "--outDir", folder, "--emptyOutDir"], { [SIGNING_KEY]: undefined });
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
	const contents = yield* Effect.forEach(files, (file) =>
		Effect.map(fs.readFile(path.join(folder, file)), (content) => [path.join(PAGE_FOLDER, file), content] as const),
	);
	const built = new Map<string, Uint8Array>(contents);
	const fixed = phoneViewport(page);
	const named = host === undefined ? fixed : fixed.replace(COVERS_THE_SCREEN, (viewport) => `<script src="/${HOST_SCRIPT}"></script>${viewport}`);
	built.set(path.join(PAGE_FOLDER, "index.html"), new TextEncoder().encode(named));
	if (host !== undefined) {
		built.set(path.join(PAGE_FOLDER, HOST_SCRIPT), new TextEncoder().encode(pageHostScript(host)));
	}
	return built;
}, Effect.scoped);
