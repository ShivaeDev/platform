import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { services } from "#services.ts";
import { answerOf, type CliAnswer, cliVerbs } from "#test/cliAnswers.ts";
import { closedReaderRun } from "#test/closedReaderRun.ts";
import { type SkillsRepository, skillReadouts } from "#test/skillDistribution.ts";
import { commitAll, git, mergeBranch } from "#testing/adapters/git.ts";
import { linkBin } from "#testing/adapters/hookRepository.ts";
import { formatTree } from "#testing/adapters/qualityTree.ts";
import { DEFAULT_FILES, linkCompiler, linkEffect, linkPackage, packageRoot, type SeedFile } from "#testing/adapters/tree.ts";

interface RepositoryEngine extends SkillsRepository {
	answer: CliAnswer | undefined;
	environment: Readonly<Record<string, string>>;
	readonly root: string;
}

const INSTALLED: readonly SeedFile[] = DEFAULT_FILES.filter((file) => file.path !== "src/value.ts");

function writeAll(root: string, files: readonly SeedFile[]): void {
	for (const file of files) {
		const path = join(root, file.path);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, file.content);
	}
}

function pathsOf(files: readonly SeedFile[]): string {
	return files.map((file) => file.path).join(", ");
}

export const repositoryStory = storyKit({
	create: () =>
		Effect.acquireRelease(
			Effect.sync((): RepositoryEngine => ({ answer: undefined, environment: {}, root: mkdtempSync(join(tmpdir(), "quality-repository-")) })),
			(engine) => Effect.sync(() => rmSync(engine.root, { force: true, recursive: true })),
		),
	inspect: ({ answer }) => ({ answer }),
	layer: services,
	name: "Quality repository",
	stages: ["repository", "formatting", "generation", "history"],
	verbs: (engine, story) => ({
		...cliVerbs(engine, story.tell),
		...skillReadouts(engine),
		commits: (message: string) =>
			Effect.suspend(() => {
				story.tell(`the author commits "${message}"`);
				return commitAll(engine.root, message);
			}),
		formats: () =>
			Effect.suspend(() => {
				story.tell("Biome formats the fixture");
				return formatTree(engine.root).pipe(
					Effect.as("formatted" as const),
					Effect.catchTag("CommandFailed", (failure) => Effect.succeed({ refusedBy: failure.command, report: failure.stderr })),
				);
			}),
		git: (...args: readonly string[]) =>
			Effect.suspend(() => {
				story.tell(`the author runs git ${args.join(" ")}`);
				return git(engine.root, ...args);
			}),
		merges: (branch: string) =>
			Effect.suspend(() => {
				story.tell(`git merges ${branch} into the current branch`);
				return mergeBranch(engine.root, branch).pipe(
					Effect.catchTag("CommandFailed", (failure) => Effect.succeed({ refusedBy: failure.command, report: failure.stderr })),
				);
			}),
		pipesToClosedReader: (...args: readonly string[]) =>
			Effect.gen(function* () {
				story.tell(`the author pipes quality ${args.join(" ")} into a reader that has already exited`);
				engine.answer = answerOf(yield* closedReaderRun(engine.root, args));
			}),
		reads: (path: string) => Effect.sync(() => (existsSync(join(engine.root, path)) ? readFileSync(join(engine.root, path), "utf8") : undefined)),
		removes: (path: string) =>
			Effect.sync(() => {
				story.tell(`the author removes ${path}`);
				rmSync(join(engine.root, path), { force: true, recursive: true });
			}),
		writes: (...files: readonly SeedFile[]) =>
			Effect.sync(() => {
				story.tell(`the author writes ${pathsOf(files)}`);
				writeAll(engine.root, files);
			}),
	}),
});

// Quality takes the folder of the chosen config as the repository root, so a folder with its own config can stand for a repository of its own.
export function qualityInstalled(...folders: readonly string[]) {
	const where = folders.length === 0 ? "" : `, and again in ${folders.join(", ")}`;
	return repositoryStory.trait("repository", `Quality is installed with its Biome preset and a .gitignore for node_modules${where}`, (engine) => {
		writeAll(engine.root, INSTALLED);
		linkPackage(engine.root);
		linkBin(engine.root);
		for (const folder of folders) {
			writeAll(
				join(engine.root, folder),
				INSTALLED.filter((file) => file.path === ".gitignore"),
			);
			linkPackage(join(engine.root, folder));
		}
	});
}

export function effectInstalled() {
	return repositoryStory.trait("repository", "Effect is installed beside Quality, so the config can import it", (engine) => {
		linkEffect(engine.root);
	});
}

export function compilerInstalled() {
	return repositoryStory.trait("repository", "the repository declares TypeScript 7 as @typescript/native, as Quality does", (engine) => {
		linkCompiler(engine.root);
	});
}

// Vitest finds the coverage provider beside its real folder, which is why the application links that folder and no provider.
export function vitestInstalled() {
	return repositoryStory.trait("repository", "Vitest is installed beside Quality, without a coverage provider", (engine) => {
		symlinkSync(realpathSync(join(packageRoot, "node_modules/vitest")), join(engine.root, "node_modules/vitest"), "dir");
	});
}

export function environmentSets(environment: Readonly<Record<string, string>>) {
	return repositoryStory.trait("repository", `the environment sets ${JSON.stringify(environment)}`, (engine) => {
		engine.environment = environment;
	});
}

export function repositoryHas(...files: readonly SeedFile[]) {
	return repositoryStory.trait("repository", `the repository contains ${pathsOf(files)}`, (engine) => writeAll(engine.root, files));
}

export function biomeFormatted() {
	return repositoryStory.trait("formatting", "Biome has formatted every file, so formatting raises no finding", function* (engine) {
		yield* formatTree(engine.root);
	});
}

export function committed(message = "Base") {
	return repositoryStory.trait("history", `git records every file in the commit "${message}"`, function* (engine) {
		if (!existsSync(join(engine.root, ".git"))) {
			yield* git(engine.root, "init", "--quiet");
		}
		yield* commitAll(engine.root, message);
	});
}
