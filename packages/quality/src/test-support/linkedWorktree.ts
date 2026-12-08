import { chmodSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { Effect, Schema } from "effect";
import { checkoutStory } from "#test/checkoutStory.ts";
import { builtRepository } from "#test/checkoutVerbs.ts";
import { runQuality } from "#testing/adapters/cli.ts";
import { git } from "#testing/adapters/git.ts";
import { withBareWorktree, withQualityAt, withScripts, withWorktree, writes } from "#testing/adapters/hookRepository.ts";
import { packageRoot, type SeedFile } from "#testing/adapters/tree.ts";

function pathsOf(files: readonly SeedFile[]): string {
	return files.map((file) => file.path).join(", ");
}

function writeAll(root: string, files: readonly SeedFile[]): void {
	for (const file of files) {
		writes(root, file.path, file.content);
	}
}

export function withoutConfig() {
	return checkoutStory.trait("repository", "the repository has no quality config, only Quality's Biome preset and src/value.ts", (engine) => {
		engine.layout.configless = true;
	});
}

export function projectIn(folder: string) {
	return checkoutStory.trait("repository", `quality.config.ts and package.json live in ${folder}/, below the repository root`, (engine) => {
		engine.layout.folder = folder;
	});
}

export function packageScripts(scripts: Readonly<Record<string, string>>) {
	const listed = Object.entries(scripts).map(([name, command]) => `${name} runs \`${command}\``);
	return checkoutStory.trait("repository", `package.json declares scripts: ${listed.join("; ")}`, (engine) => {
		engine.layout.scripts = scripts;
	});
}

export function projectHas(...files: readonly SeedFile[]) {
	return checkoutStory.trait("checkout", `the author writes ${pathsOf(files)} without committing`, (engine) => writeAll(engine.root, files));
}

export function gitExcludes(patterns: string) {
	return checkoutStory.trait("checkout", "Git's shared info/exclude ignores generated files", (engine) => {
		writes(builtRepository(engine).root, ".git/info/exclude", patterns);
	});
}

const RootManifest = Schema.fromJsonString(Schema.Struct({ packageManager: Schema.String }));

// The version is this repository's own pnpm, which the tests run under, so pnpm needs no download to honour the field.
export function pnpmDeclared() {
	const { packageManager } = Schema.decodeUnknownSync(RootManifest)(readFileSync(join(packageRoot, "..", "..", "package.json"), "utf8"));
	const [pnpm] = packageManager.split("+");
	return checkoutStory.trait("checkout", `package.json declares ${pnpm} as its packageManager`, (engine) => {
		withScripts(engine.root, engine.layout.scripts, pnpm);
	});
}

export function noPackageManifest() {
	return checkoutStory.trait("checkout", "the project has no package.json", (engine) => rmSync(join(engine.root, "package.json")));
}

export function ownHook(script: string) {
	return checkoutStory.trait("checkout", "the repository already has its own pre-commit hook", (engine) => {
		const { hook } = builtRepository(engine);
		writes(dirname(hook), "pre-commit", script);
		chmodSync(hook, 0o755);
	});
}

export function outsideGit() {
	return checkoutStory.trait("checkout", "the project is not in a git repository", (engine) => {
		rmSync(join(builtRepository(engine).root, ".git"), { force: true, recursive: true });
	});
}

export function qualityFileAt(path: string) {
	return checkoutStory.trait("checkout", `the repository runs quality from its own file ${path}`, function* (engine) {
		engine.ownQuality = yield* withQualityAt(builtRepository(engine), path);
	});
}

export interface WorktreeSetup {
	readonly dependencies?: boolean;
	readonly files?: readonly SeedFile[];
	readonly scripts?: Readonly<Record<string, string>>;
}

export function linkedWorktree(name: string, { dependencies = true, files = [], scripts }: WorktreeSetup = {}) {
	const changes = [
		dependencies ? "its dependencies installed" : "no dependencies installed",
		...(files.length === 0 ? [] : [`${pathsOf(files)} written`]),
		...(scripts === undefined ? [] : [`package.json scripts ${JSON.stringify(scripts)}`]),
	];
	return checkoutStory.trait("checkout", `a linked worktree .worktrees/${name} has ${changes.join(", ")}`, function* (engine) {
		const repository = builtRepository(engine);
		const at = join(repository.root, ".worktrees", name);
		const folder = join(yield* (dependencies ? withWorktree : withBareWorktree)(repository, name, at), repository.folder);
		writeAll(folder, files);
		if (scripts !== undefined) {
			withScripts(folder, scripts);
		}
		engine.worktrees.set(name, folder);
	});
}

export function hookInstalled() {
	return checkoutStory.trait("hook", "quality hooks install has installed quality's pre-commit hook", function* (engine) {
		const run = yield* runQuality(engine.root, "hooks", "install");
		if (run.exitCode !== 0) {
			return yield* Effect.die(new Error(`quality hooks install failed: ${run.stderr}`));
		}
	});
}

export function stagedPreCommit() {
	return checkoutStory.trait("repository", 'quality.config.ts sets preCommit: "staged"', (engine) => {
		engine.layout.preCommit = "staged";
	});
}

export function stages(...files: readonly SeedFile[]) {
	return checkoutStory.trait("checkout", `the author writes and stages ${pathsOf(files)}`, function* (engine) {
		writeAll(engine.root, files);
		yield* git(engine.root, "add", "--", ...files.map((file) => file.path));
	});
}

export function inCloudSession() {
	return checkoutStory.trait("checkout", "the author commits in a Claude Code cloud session, where CLAUDE_CODE_REMOTE is true", (engine) => {
		engine.environment = { "CLAUDE_CODE_REMOTE": "true" };
	});
}

export function deletes(path: string) {
	return checkoutStory.trait("checkout", `the author deletes ${path} without staging the deletion`, (engine) => rmSync(join(engine.root, path)));
}

export function makesExecutable(path: string) {
	return checkoutStory.trait("checkout", `the author makes ${path} executable without staging the mode change`, (engine) => {
		chmodSync(join(engine.root, path), 0o755);
	});
}

export function stagesLink(path: string, target: string) {
	return checkoutStory.trait("checkout", `the author links ${path} to ${target} and stages the link`, function* (engine) {
		symlinkSync(target, join(engine.root, path));
		yield* git(engine.root, "add", "--", path);
	});
}

export function relinks(path: string, target: string) {
	return checkoutStory.trait("checkout", `the author points the link ${path} at ${target} without staging it`, (engine) => {
		rmSync(join(engine.root, path));
		symlinkSync(target, join(engine.root, path));
	});
}

export function checkoutFails(path: string) {
	return checkoutStory.trait(
		"checkout",
		`Git's required smudge filter for ${path} fails, so writing its staged content to disk fails`,
		function* (engine) {
			const repository = builtRepository(engine);
			yield* git(repository.root, "config", "filter.broken.clean", "cat");
			yield* git(repository.root, "config", "filter.broken.smudge", "false");
			yield* git(repository.root, "config", "filter.broken.required", "true");
			writes(repository.root, ".git/info/attributes", `/${join(repository.folder, path)} filter=broken\n`);
		},
	);
}
