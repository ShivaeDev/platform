import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Layer, Path, Record } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { initRepository } from "#release/test-support/git.ts";
import { relatedTests } from "#test/relatedTests.ts";

const write = Effect.fnUntraced(function* (root: string, sources: Readonly<Record<string, string>>) {
	const files = yield* FileSystem.FileSystem;
	const { dirname } = yield* Path.Path;
	yield* Effect.forEach(Record.toEntries(sources), ([path, text]) =>
		Effect.andThen(files.makeDirectory(dirname(`${root}${path}`), { recursive: true }), files.writeFileString(`${root}${path}`, text)),
	);
});

const repository = Effect.fnUntraced(function* () {
	const files = yield* FileSystem.FileSystem;
	const root = `${yield* files.makeTempDirectoryScoped({ prefix: "platform-changes-" })}/`;
	yield* initRepository(root);
	return { root };
});

export const changes = storyKit({
	create: repository,
	layer: Compiler.layer.pipe(Layer.provideMerge(NodeServices.layer)),
	name: "Changes To A Repository",
	stages: ["repository"],
	verbs: ({ root }) => ({
		change: (...files: readonly string[]) => relatedTests(root, files),
		write: (path: string, text: string) => write(root, { [path]: text }),
	}),
});

export const notesAndTheirPages = changes.trait("repository", "the pages package shows the titles of the notes package", function* ({ root }) {
	const files = yield* FileSystem.FileSystem;
	yield* write(root, {
		"examples/starter/src/app.spec.ts": "",
		"packages/create-app/src/template.spec.ts": "",
		"packages/notes/package.json": JSON.stringify({
			exports: { "./*.ts": { "@shivaedev/source": "./src/*.ts" } },
			imports: { "#*.ts": "./src/*.ts" },
			name: "@shivaedev/notes",
			type: "module",
		}),
		"packages/notes/src/note.ts": 'export { title } from "#title.ts";',
		"packages/notes/src/title.ts": 'export const title = "Milk"; export type Title = string;',
		"packages/pages/package.json": JSON.stringify({ name: "@shivaedev/pages", type: "module" }),
		"packages/pages/src/later.spec.ts": 'await import("@shivaedev/notes/note.ts");',
		"packages/pages/src/list.spec.ts": 'import { title } from "@shivaedev/notes/note.ts"; title;',
		"packages/pages/src/other.spec.ts": 'import type { Title } from "@shivaedev/notes/title.ts"; const none: Title = "";',
		"packages/pages/src/print.ts": 'import { title } from "@shivaedev/notes/title.ts"; title;',
		"packages/pages/src/printed.spec.ts": 'new URL("./print.ts", import.meta.url);',
		"packages/pages/src/setup.ts": "",
		"packages/pages/src/unused.ts": "",
		"packages/pages/vitest.config.ts": 'new URL("./src/setup.ts", import.meta.url);',
	});
	yield* files.makeDirectory(`${root}node_modules/@shivaedev`, { recursive: true });
	yield* files.symlink(`${root}packages/notes`, `${root}node_modules/@shivaedev/notes`);
});
