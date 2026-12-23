import { Effect, FileSystem, Path } from "effect";
import type { AssetOptions } from "#AssetOptions.ts";

const SCRIPT = /<script\b[^>]*>/giu;

// The script that starts the app's page. Vite names it after everything the page loads, so it changes with the page and only with it.
export const pageScript = Effect.fn("Server.pageScript")(function* ({ index = "index.html", root }: AssetOptions) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const page = yield* fs.readFileString(path.join(root, index)).pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed("")));
	const module = page.match(SCRIPT)?.find((tag) => /\btype=["']module["']/iu.test(tag) && /\bsrc=/iu.test(tag));
	return /\bsrc=["'](?<src>[^"']+)["']/iu.exec(module ?? "")?.groups?.src;
});
