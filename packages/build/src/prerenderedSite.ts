import { Effect, FileSystem, Option, Path, Schema } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { BuildFailure } from "#BuildFailure.ts";
import { MANIFEST_FILE, manifestOf, PATHS_FILE, PRERENDERED_FOLDER, pathsOf, prerenderedDocument, RenderedPage } from "#prerenderedDocuments.ts";
import { namesImagePath } from "#prerenderedHead.ts";
import { projectFolder } from "#project.ts";

const RenderedPages = Schema.Array(RenderedPage);

// An application opts in by writing this file, so a build without marketing pages runs no second bundle.
export const prerenderEntry = Effect.fn("Build.prerenderEntry")(function* (viteRoot: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const entry = path.join(yield* projectFolder(viteRoot), "src", "client", "prerender.ts");
	return (yield* fs.exists(entry)) ? Option.some(entry) : Option.none();
});

const imageOrigin = publicOrigin.pipe(
	Effect.map(({ origin }) => origin),
	Effect.mapError(
		() =>
			new BuildFailure({
				message:
					"src/client/prerender.ts names a preview image by its path, which the build addresses from PUBLIC_URL; set PUBLIC_URL to the app's URL",
			}),
	),
);

export const writePrerendered = Effect.fn("Build.writePrerendered")(function* (outDir: string, rendered: unknown) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const pages = yield* Schema.decodeUnknownEffect(RenderedPages)(rendered).pipe(
		Effect.mapError(
			(error) =>
				new BuildFailure({
					message: `src/client/prerender.ts: \`render\` must resolve to prerenderPages' pages, { path, head, body }[]: ${error.message}`,
				}),
		),
	);
	const template = yield* fs.readFileString(path.join(outDir, "index.html"));
	const origin = pages.some((page) => namesImagePath(page.head)) ? yield* imageOrigin : undefined;
	const documents = yield* Effect.forEach(pages, (page) =>
		Effect.fromResult(prerenderedDocument(template, page, origin)).pipe(Effect.mapError((message) => new BuildFailure({ message }))),
	);
	const folder = path.join(outDir, PRERENDERED_FOLDER);
	yield* fs.remove(folder, { force: true, recursive: true });
	yield* fs.makeDirectory(folder, { recursive: true });
	yield* Effect.forEach(documents, (document) =>
		Effect.gen(function* () {
			const file = path.join(folder, document.file);
			yield* fs.makeDirectory(path.dirname(file), { recursive: true });
			yield* fs.writeFileString(file, document.html);
		}),
	);
	yield* fs.writeFileString(path.join(folder, MANIFEST_FILE), manifestOf(documents));
	yield* fs.writeFileString(path.join(outDir, PATHS_FILE), pathsOf(documents));
	return documents;
});
