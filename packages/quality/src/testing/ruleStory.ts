import { Effect, FileSystem, Path } from "effect";
import type { CommandResult } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { Finding } from "#rule.ts";
import { runQuality } from "#testing/adapters/cli.ts";
import { sharedServices } from "#testing/adapters/sharedServices.ts";
import { packageRoot, type SeedFile } from "#testing/adapters/tree.ts";
import { type AnnotatedFiles, withMarks, withoutMarks } from "#testing/annotatedFiles.ts";
import { type RuleEngine, ruleChecks } from "#testing/ruleChecks.ts";

const writeAll = Effect.fn("RuleStory.writeAll")(function* (root: string, files: readonly SeedFile[]) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (const file of files) {
		const target = path.join(root, file.path);
		yield* fs.makeDirectory(path.dirname(target), { recursive: true });
		yield* fs.writeFileString(target, file.content);
	}
});

function pathsOf(files: readonly SeedFile[]): string {
	return files.map((file) => file.path).join(", ");
}

export function locationOf(finding: Finding): string {
	return finding.line === undefined ? finding.file : `${finding.file}:${finding.line}`;
}

function checked(engine: RuleEngine) {
	if (engine.findings === undefined) {
		return Effect.die(new Error("Check a rule before reading its findings"));
	}
	return Effect.succeed(engine.findings);
}

function answered(engine: RuleEngine) {
	if (engine.answer === undefined) {
		return Effect.die(new Error("Run the gate before reading its answer"));
	}
	return Effect.succeed(engine.answer);
}

function shown(engine: RuleEngine) {
	if (engine.shown === undefined) {
		return Effect.die(new Error("Show an example with repositoryShows before reading its marks"));
	}
	return Effect.succeed(engine.shown);
}

function outcomeOf({ exitCode }: CommandResult): string {
	if (exitCode === 0) {
		return "passed";
	}
	if (exitCode === 1) {
		return "rejected";
	}
	if (exitCode === 2) {
		return "invalid";
	}
	return `exited ${String(exitCode)}`;
}

export function makeRuleStory() {
	const ruleStory = storyKit({
		create: () =>
			Effect.gen(function* () {
				const fs = yield* FileSystem.FileSystem;
				const root = yield* fs.makeTempDirectoryScoped({ prefix: "quality-rule-" });
				const engine: RuleEngine = { answer: undefined, failure: undefined, findings: undefined, root };
				return engine;
			}),
		inspect: ({ findings }) => ({ findings }),
		layer: sharedServices,
		name: "Quality rule",
		stages: ["repository"],
		verbs: (engine, story) => ({
			...ruleChecks(engine, story.tell),
			findings: () => checked(engine),
			gate: Effect.fn("RuleStory.gate")(function* () {
				story.tell("quality runs the full repository gate");
				engine.answer = yield* runQuality(engine.root, "lint", "--full");
			}),
			gateOutcome: () => Effect.map(answered(engine), outcomeOf),
			gateReport: () => Effect.map(answered(engine), (answer) => answer.stdout + answer.stderr),
			gateReports: (prefix: string) =>
				Effect.map(answered(engine), (answer) =>
					answer.stdout
						.split("\n\n")
						.filter((section) => section.startsWith(`error ${prefix}`))
						.join("\n\n"),
				),
			locations: () => Effect.map(checked(engine), (findings) => findings.map(locationOf)),
			marked: () => Effect.zipWith(shown(engine), checked(engine), withMarks),
			messages: () => Effect.map(checked(engine), (findings) => findings.map((finding) => finding.message)),
			removes: Effect.fn("RuleStory.removes")(function* (path: string) {
				story.tell(`the author removes ${path}`);
				const fs = yield* FileSystem.FileSystem;
				const paths = yield* Path.Path;
				yield* fs.remove(paths.join(engine.root, path), { force: true, recursive: true });
			}),
			writes: (...files: readonly SeedFile[]) => {
				story.tell(`the author writes ${pathsOf(files)}`);
				return writeAll(engine.root, files);
			},
		}),
	});

	function repositoryHas(...files: readonly SeedFile[]) {
		return ruleStory.trait("repository", `the repository contains ${pathsOf(files)}`, (engine) => writeAll(engine.root, files));
	}

	function repositoryLinks(path: string, target: string) {
		return ruleStory.trait("repository", `the repository links ${path} to ${target}`, (engine) =>
			Effect.gen(function* () {
				const fs = yield* FileSystem.FileSystem;
				const paths = yield* Path.Path;
				yield* fs.makeDirectory(paths.dirname(paths.join(engine.root, path)), { recursive: true });
				yield* fs.symlink(target, paths.join(engine.root, path));
			}),
		);
	}

	function repositoryShows(example: AnnotatedFiles) {
		const files = withoutMarks(example);
		return ruleStory.trait("repository", `the repository shows ${pathsOf(files)}`, (engine) => {
			engine.shown = example;
			return writeAll(engine.root, files);
		});
	}

	function qualityInstalled() {
		return repositoryLinks("node_modules/@shivaedev/quality", packageRoot);
	}

	const harness: typeof ruleStory & {
		readonly qualityInstalled: typeof qualityInstalled;
		readonly repositoryHas: typeof repositoryHas;
		readonly repositoryLinks: typeof repositoryLinks;
		readonly repositoryShows: typeof repositoryShows;
	} = { ...ruleStory, qualityInstalled, repositoryHas, repositoryLinks, repositoryShows };
	return harness;
}
