import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { runQuality } from "@shivaedev/quality/testing/adapters/cli.ts";
import { defaultTree } from "@shivaedev/quality/testing/adapters/tree.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const biome = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");

export const qualityKit = storyKit({
	create: () => Effect.acquireRelease(Effect.sync(defaultTree), (root) => Effect.sync(() => rmSync(root, { force: true, recursive: true }))),
	layer: NodeServices.layer,
	name: "Quality repository",
	stages: ["repository"],
	verbs: (root, story) => ({
		biomeWrite: () =>
			Effect.suspend(() => {
				story.tell("run biome check --write --unsafe with the shared preset");
				return runCommand(process.execPath, [biome, "check", "--write", "--unsafe", "."], { cwd: root });
			}),
		fix: () => {
			story.tell("run the repository formatter through quality fix");
			return runQuality(root, "fix");
		},
		fullLint: () => {
			story.tell("lint the repository through Quality with every check, Biome's scanner half included");
			return runQuality(root, "lint", "--full");
		},
		lint: () => {
			story.tell("lint the repository through Quality");
			return runQuality(root, "lint");
		},
		read: (path: string) => readFileSync(join(root, path), "utf8"),
	}),
});

export const indexOfComparison = qualityKit.trait("repository", "an author checks membership with indexOf", (root) => {
	writeFileSync(join(root, "src/contains.ts"), "export function contains(value: number): boolean {\n\treturn [1, 2, 3].indexOf(value) !== -1;\n}\n");
});
