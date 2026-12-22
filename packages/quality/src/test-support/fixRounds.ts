import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Console, Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { settle, snapshotOf } from "#cli/fix.ts";
import { services } from "#services.ts";
import { capturing, type Output } from "#testing/adapters/cli.ts";
import type { SeedFile } from "#testing/adapters/tree.ts";

interface FixEngine {
	failure: string | undefined;
	fixed: readonly SeedFile[];
	formatted: readonly SeedFile[];
	readonly output: Output;
	readonly root: string;
}

function writeAll(root: string, files: readonly SeedFile[]): number {
	for (const file of files) {
		mkdirSync(dirname(join(root, file.path)), { recursive: true });
		writeFileSync(join(root, file.path), file.content);
	}
	return files.length;
}

function pathsOf(files: readonly SeedFile[]): string {
	return files.map((file) => file.path).join(", ");
}

export const fixRounds = storyKit({
	create: () =>
		Effect.acquireRelease(
			Effect.sync(
				(): FixEngine => ({
					failure: undefined,
					fixed: [],
					formatted: [],
					output: { stderr: "", stdout: "" },
					root: mkdtempSync(join(tmpdir(), "quality-fix-")),
				}),
			),
			(engine) => Effect.sync(() => rmSync(engine.root, { force: true, recursive: true })),
		),
	inspect: ({ failure, output }) => ({ failure, rounds: output.stdout }),
	layer: services,
	name: "Quality fix rounds",
	stages: ["repository", "biome"],
	verbs: (engine, story) => ({
		failure: () => Effect.sync(() => engine.failure),
		fixes: () =>
			Effect.gen(function* () {
				story.tell("the author runs quality fix, which repeats Biome's fix pass and format pass in rounds");
				const passes = [
					{ label: "with fixes", run: Effect.sync(() => writeAll(engine.root, engine.fixed)) },
					{ label: "with the format pass", run: Effect.sync(() => writeAll(engine.root, engine.formatted)) },
				];
				engine.failure = yield* settle({ passes, snapshot: snapshotOf(engine.root) }).pipe(
					Effect.provideService(Console.Console, capturing(engine.output)),
					Effect.match({ onFailure: ({ message }) => message, onSuccess: () => undefined }),
				);
			}),
	}),
});

export function repositoryHas(...files: readonly SeedFile[]) {
	return fixRounds.trait("repository", `the repository contains ${pathsOf(files)}`, (engine) => {
		writeAll(engine.root, files);
	});
}

export function fixPassWrites(...files: readonly SeedFile[]) {
	return fixRounds.trait("biome", `Biome's fix pass writes its own version of ${pathsOf(files)} in every round`, (engine) => {
		engine.fixed = files;
	});
}

export function formatPassRestores(...files: readonly SeedFile[]) {
	return fixRounds.trait("biome", `Biome's format pass restores ${pathsOf(files)} in every round`, (engine) => {
		engine.formatted = files;
	});
}
