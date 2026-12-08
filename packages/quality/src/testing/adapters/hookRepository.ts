import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Effect } from "effect";
import sortPackageJson from "sort-package-json";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { shellWords } from "#hooks/command.ts";
import { qualityArgs, type Run } from "#testing/adapters/cli.ts";
import { commitAll, git, isolatedEnvironment } from "#testing/adapters/git.ts";
import { formatTree } from "#testing/adapters/qualityTree.ts";
import { DEFAULT_FILES, linkPackage, type SeedFile, seedTree } from "#testing/adapters/tree.ts";

export interface HookRepository {
	readonly folder: string;
	readonly hook: string;
	readonly root: string;
}

export interface HookSetup {
	readonly configless?: boolean;
	readonly files?: readonly SeedFile[];
	readonly folder?: string;
	readonly preCommit?: "staged" | undefined;
	readonly scripts?: Readonly<Record<string, string>>;
}

const CHECKS_LOG = "checks.log";

const SOURCE_EXPORTS = {
	"./*.ts": Object.fromEntries([
		["@shivaedev/source", "./src/*.ts"],
		["types", "./dist/*.d.ts"],
		["default", "./dist/*.js"],
	]),
};

// Pre-commit scripts write to the hook's own output streams, so a run in this process reads what they did from a log.
export function logs(line: string): string {
	return `echo ${line} >> ${CHECKS_LOG}`;
}

export function checksLog(root: string): string {
	return existsSync(join(root, CHECKS_LOG)) ? readFileSync(join(root, CHECKS_LOG), "utf8") : "";
}

const CLEAN: SeedFile = { content: "export function full(): number {\n\treturn 1;\n}\n", path: "src/full.ts" };

const BIN = `#!/bin/sh\nexec node ${shellWords(qualityArgs([]))} "$@"\n`;

function config(preCommit: "staged" | undefined): SeedFile {
	const mode = preCommit === undefined ? "" : ` preCommit: "${preCommit}",`;
	return {
		content: `export default {${mode} rules: { "structure/max-lines": { options: { source: 3 } } }, sources: ["src"] };\n`,
		path: "quality.config.ts",
	};
}

export function writes(root: string, path: string, content: string): void {
	mkdirSync(dirname(join(root, path)), { recursive: true });
	writeFileSync(join(root, path), content);
}

function manifest(fields: Readonly<Record<string, unknown>>): string {
	return `${JSON.stringify(sortPackageJson({ exports: SOURCE_EXPORTS, type: "module", ...fields }), null, "\t")}\n`;
}

function withBin(root: string): void {
	writes(root, "node_modules/.bin/quality", BIN);
	chmodSync(join(root, "node_modules/.bin/quality"), 0o755);
}

// Use the installed bin boundary so hooks run the executable a package manager would link.
export const hookRepository = Effect.fn("QualityTesting.hookRepository")(function* ({
	configless = false,
	files = configless ? DEFAULT_FILES : [CLEAN],
	folder = "",
	preCommit,
	scripts = {},
}: HookSetup = {}) {
	const root = seedTree(
		[
			...(configless
				? []
				: [
						config(preCommit),
						{ content: "node_modules/\n", path: ".gitignore" },
						{ content: '{ "extends": ["@shivaedev/quality/biome/preset.json"] }\n', path: "biome.json" },
					]),
			{ content: "loglevel=silent\n", path: ".npmrc" },
			{ content: manifest({ scripts }), path: "package.json" },
			...files,
		].map((file) => ({
			...file,
			path: join(folder, file.path),
		})),
		[{ content: "node_modules/\n", path: ".gitignore" }],
	);
	withBin(join(root, folder));
	linkPackage(join(root, folder));
	yield* formatTree(join(root, folder));
	yield* git(root, "init", "--quiet");
	yield* commitAll(root, "Base");
	return { folder, hook: join(root, ".git", "hooks", "pre-commit"), root } satisfies HookRepository;
});

export function withScripts(root: string, scripts: Readonly<Record<string, string>>, packageManager?: string): string {
	writes(root, "package.json", manifest({ packageManager, scripts }));
	return root;
}

export const withQualityAt = Effect.fn("QualityTesting.withQualityAt")(function* (repository: HookRepository, path: string) {
	writes(repository.root, path, 'import "@shivaedev/quality/cli.ts";\n');
	writes(repository.root, "package.json", manifest({ bin: { quality: `./${path}` }, devDependencies: { "@shivaedev/quality": "0.0.0" } }));
	yield* formatTree(repository.root);
	return join(repository.root, path);
});

export const withBareWorktree = Effect.fn("QualityTesting.withBareWorktree")(function* (repository: HookRepository, name: string, at?: string) {
	const root = at ?? seedTree([]);
	yield* git(repository.root, "worktree", "add", "--quiet", "-b", name, root);
	return root;
});

export const withWorktree = Effect.fn("QualityTesting.withWorktree")(function* (repository: HookRepository, name: string, at?: string) {
	const root = yield* withBareWorktree(repository, name, at);
	withBin(join(root, repository.folder));
	linkPackage(join(root, repository.folder));
	return root;
});

export const commits = Effect.fn("QualityTesting.commits")(function* (
	cwd: string,
	message: string,
	environment: Readonly<Record<string, string>> = {},
	staging = "--allow-empty",
) {
	const { exitCode, stderr, stdout } = yield* runCommand("git", ["commit", "--quiet", staging, "--message", message], {
		cwd,
		env: { ...isolatedEnvironment(cwd), ...environment },
	});
	return { status: exitCode, stderr, stdout } satisfies Run;
});

export function hookText(repository: HookRepository): string | undefined {
	return existsSync(repository.hook) ? readFileSync(repository.hook, "utf8") : undefined;
}

export function hookMode(repository: HookRepository): number {
	return statSync(repository.hook).mode & 0o777;
}
