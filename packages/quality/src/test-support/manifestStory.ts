import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type CliAnswer, cliVerbs } from "#test/cliAnswers.ts";
import { sharedServices } from "#testing/adapters/sharedServices.ts";
import { config, linkPackage, type SeedFile, seedTree } from "#testing/adapters/tree.ts";

interface ManifestEngine {
	answer: CliAnswer | undefined;
	readonly root: string;
}

function repository(): string {
	const root = seedTree([
		config('{ sources: ["src"] }'),
		{ content: "node_modules/\nignored/\n", path: ".gitignore" },
		{ content: '{ "extends": ["@shivaedev/quality/biome/preset.json"] }\n', path: "biome.json" },
		{ content: "export const MAX_DEPTH = 4;\nexport const MAX_ITEMS = 10;\n", path: "src/limits.ts" },
	]);
	linkPackage(root);
	return root;
}

export const manifestStory = storyKit({
	create: () =>
		Effect.acquireRelease(
			Effect.sync((): ManifestEngine => ({ answer: undefined, root: repository() })),
			(engine) => Effect.sync(() => rmSync(engine.root, { force: true, recursive: true })),
		),
	inspect: ({ answer }) => ({ answer }),
	layer: sharedServices,
	name: "Quality manifest",
	stages: ["repository"],
	verbs: (engine, story) => ({
		...cliVerbs(engine, story.tell),
		reads: (path: string) => Effect.sync(() => (existsSync(join(engine.root, path)) ? readFileSync(join(engine.root, path), "utf8") : undefined)),
		reportLines: (text: string) => Effect.sync(() => (engine.answer?.stdout ?? "").split("\n").filter((line) => line.includes(text))),
	}),
});

export function repositoryHas(...files: readonly SeedFile[]) {
	return manifestStory.trait("repository", `the repository contains ${files.map((file) => file.path).join(", ")}`, (engine) => {
		for (const file of files) {
			const path = join(engine.root, file.path);
			mkdirSync(dirname(path), { recursive: true });
			writeFileSync(path, file.content);
		}
	});
}
