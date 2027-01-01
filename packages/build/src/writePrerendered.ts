import { Effect, FileSystem, Path, Schema } from "effect";
import { appIcons } from "#appIcons.ts";
import { appLook } from "#appLook.ts";
import { BuildFailure } from "#BuildFailure.ts";
import { codeOf, type Scripts } from "#codeOf.ts";
import { inlinedStyles } from "#inlinedStyles.ts";
import { PICTURES_FOLDER, pictureDrawer } from "#pictureDrawer.ts";
import {
	appDocument,
	MANIFEST_FILE,
	manifestOf,
	PATHS_FILE,
	PRERENDERED_FOLDER,
	pathsOf,
	prerenderedDocument,
	RenderedPage,
	withTags,
} from "#prerenderedDocuments.ts";
import { searchFiles } from "#searchFiles.ts";

const RenderedPages = Schema.Array(RenderedPage);

export const writePrerendered = Effect.fn("Build.writePrerendered")(function* (outDir: string, rendered: unknown, scripts: Scripts) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const all = yield* Schema.decodeUnknownEffect(RenderedPages)(rendered).pipe(
		Effect.mapError(
			(error) =>
				new BuildFailure({
					message: `src/client/prerender.ts: \`render\` must resolve to prerenderPages' pages, { path, kind, head, body }[]: ${error.message}`,
				}),
		),
	);
	const pages = all.filter(({ kind }) => kind !== "app");
	const index = path.join(outDir, "index.html");
	const built = yield* fs.readFileString(index);
	const folder = path.join(outDir, PRERENDERED_FOLDER);
	yield* fs.remove(folder, { force: true, recursive: true });
	yield* fs.makeDirectory(path.join(folder, PICTURES_FOLDER), { recursive: true });
	const look = yield* appLook(outDir, built);
	const icons = yield* appIcons(built, look);
	yield* Effect.forEach(icons.files, ({ content, file }) => fs.writeFile(path.join(folder, file), content));
	const template = withTags(built, icons.tags);
	yield* fs.writeFileString(index, template);
	const withStyles = yield* inlinedStyles(outDir, template);
	const drawPicture = yield* pictureDrawer(template, look);
	const pictureOf = Effect.fnUntraced(function* (address: string, share: Parameters<typeof drawPicture>[1]) {
		const picture = yield* drawPicture(address, share);
		yield* fs.writeFile(path.join(folder, picture.file), picture.png);
		return picture;
	});
	function scriptsFor({ code }: RenderedPage) {
		return code === undefined ? [] : codeOf(scripts, code);
	}
	function preloads(page: RenderedPage) {
		return scriptsFor(page)
			.map((file) => `<link rel="modulepreload" crossorigin href="${file}">`)
			.join("");
	}
	const landing = pages.find((page) => page.path === "/")?.share;
	const app = appDocument(template, yield* pictureOf("/", landing ?? {}));
	const documents = yield* Effect.forEach(pages, (page) =>
		Effect.gen(function* () {
			const picture = page.share === undefined ? undefined : yield* pictureOf(page.path, page.share);
			return yield* Effect.fromResult(prerenderedDocument(withTags(template, preloads(page)), page, picture)).pipe(
				Effect.mapBoth({
					onFailure: (message) => new BuildFailure({ message }),
					onSuccess: (document) => (page.body === undefined ? document : { ...document, html: withStyles(document.html) }),
				}),
			);
		}),
	);
	const marketing = documents.filter(({ kind }) => kind === "marketing");
	const files = [
		...[app, ...documents].map(({ file, html, kind, path: address }) => ({ file, kind, path: address, text: html })),
		...(marketing.length === 0 ? [] : searchFiles(marketing.map((page) => page.path))).map((file) => ({ ...file, kind: "marketing" as const })),
	];
	yield* Effect.forEach(files, (document) =>
		Effect.gen(function* () {
			const file = path.join(folder, document.file);
			yield* fs.makeDirectory(path.dirname(file), { recursive: true });
			yield* fs.writeFileString(file, document.text);
		}),
	);
	yield* fs.writeFileString(
		path.join(folder, MANIFEST_FILE),
		manifestOf([
			...files,
			...all.flatMap((page) => {
				const found = page.kind === "app" ? scriptsFor(page) : [];
				return found.length === 0 ? [] : [{ file: app.file, kind: page.kind, path: page.path, scripts: found }];
			}),
		]),
	);
	yield* fs.writeFileString(path.join(outDir, PATHS_FILE), pathsOf(marketing));
});
