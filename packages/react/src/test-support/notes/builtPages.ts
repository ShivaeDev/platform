import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem, Path } from "effect";

function pageOf(build: string) {
	return `<html><head><script type="module" crossorigin src="/assets/index-${build}.js"></script></head><body></body></html>`;
}

// What `vite build` leaves for the host: a page whose script is named after the build.
export const builtPages = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.makeTempDirectoryScoped({ prefix: "notes-pages-" });
	return { builds: (build: string) => Effect.orDie(fs.writeFileString(path.join(root, "index.html"), pageOf(build))), root };
}).pipe(Effect.provide(NodeServices.layer));
