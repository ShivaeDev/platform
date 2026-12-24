import { Effect, FileSystem, Path, Schema } from "effect";
import { BuildFailure } from "#BuildFailure.ts";
import { PICTURES_FOLDER, pictureDrawer } from "#pictureDrawer.ts";
import { MANIFEST_FILE, manifestOf, PATHS_FILE, PRERENDERED_FOLDER, pathsOf, prerenderedDocument, RenderedPage } from "#prerenderedDocuments.ts";
import { searchFiles } from "#searchFiles.ts";

const RenderedPages = Schema.Array(RenderedPage);

export const writePrerendered = Effect.fn("Build.writePrerendered")(function* (outDir: string, rendered: unknown) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const pages = yield* Schema.decodeUnknownEffect(RenderedPages)(rendered).pipe(
		Effect.mapError(
			(error) =>
				new BuildFailure({
					message: `src/client/prerender.ts: \`render\` must resolve to prerenderPages' pages, { path, kind, head, body }[]: ${error.message}`,
				}),
		),
	);
	const template = yield* fs.readFileString(path.join(outDir, "index.html"));
	const folder = path.join(outDir, PRERENDERED_FOLDER);
	yield* fs.remove(folder, { force: true, recursive: true });
	yield* fs.makeDirectory(path.join(folder, PICTURES_FOLDER), { recursive: true });
	const drawPicture = yield* pictureDrawer(outDir, template);
	const documents = yield* Effect.forEach(pages, (page) =>
		Effect.gen(function* () {
			const picture = page.share === undefined ? undefined : yield* drawPicture(page.path, page.share);
			if (picture !== undefined) {
				yield* fs.writeFile(path.join(folder, picture.file), picture.png);
			}
			return yield* Effect.fromResult(prerenderedDocument(template, page, picture)).pipe(Effect.mapError((message) => new BuildFailure({ message })));
		}),
	);
	const marketing = documents.filter((_document, index) => pages[index]?.kind === "marketing");
	const files = [
		...documents.map(({ file, html, path: address, visitors }) => ({ file, path: address, text: html, visitors })),
		...searchFiles(marketing.map((page) => page.path)).map((file) => ({ ...file, visitors: false })),
	];
	yield* Effect.forEach(files, (document) =>
		Effect.gen(function* () {
			const file = path.join(folder, document.file);
			yield* fs.makeDirectory(path.dirname(file), { recursive: true });
			yield* fs.writeFileString(file, document.text);
		}),
	);
	yield* fs.writeFileString(path.join(folder, MANIFEST_FILE), manifestOf(files));
	yield* fs.writeFileString(path.join(outDir, PATHS_FILE), pathsOf(marketing));
});
