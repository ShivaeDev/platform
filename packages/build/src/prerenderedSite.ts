import { Effect, FileSystem, Option, Path, Schema } from "effect";
import { BuildFailure } from "#BuildFailure.ts";
import { MANIFEST_FILE, manifestOf, PRERENDERED_FOLDER, prerenderedDocument, RenderedPage } from "#prerenderedDocuments.ts";
import { projectFolder } from "#project.ts";

const RenderedPages = Schema.Array(RenderedPage);

// An application opts in by writing this file, so a build without marketing pages runs no second bundle.
export const prerenderEntry = Effect.fn("Build.prerenderEntry")(function* (viteRoot: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const entry = path.join(yield* projectFolder(viteRoot), "src", "client", "prerender.ts");
	return (yield* fs.exists(entry)) ? Option.some(entry) : Option.none();
});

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
	const documents = yield* Effect.forEach(pages, (page) => {
		const document = prerenderedDocument(template, page);
		return typeof document === "string" ? Effect.fail(new BuildFailure({ message: document })) : Effect.succeed(document);
	});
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
	return documents;
});
