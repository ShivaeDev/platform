import { existsSync, readdirSync, readFileSync, readlinkSync, realpathSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Effect, Schema } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";
import { commitsIn } from "#test/appReadouts.ts";
import type { Engine } from "#test/generate.ts";
import { linkStarterModules } from "#test/starterModules.ts";

const HOOK_MARK = "Installed by @shivaedev/quality";
const GateRecord = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Struct({ staged: Schema.String })));

function lines(text: string) {
	return text.split("\n").filter((line) => line !== "");
}

function hookAt(path: string) {
	if (!existsSync(path)) {
		return "no hook";
	}
	return readFileSync(path, "utf8").includes(HOOK_MARK) ? "Quality's hook" : "another hook";
}

function contents(folder: string) {
	return new Map(appFiles(folder).map((path) => [path, readFileSync(join(folder, path), "utf8")]));
}

function appFiles(folder: string) {
	return readdirSync(folder, { recursive: true, withFileTypes: true })
		.filter((file) => file.isFile() && file.name !== "installation.json")
		.map((file) => relative(folder, join(file.parentPath, file.name)))
		.filter((path) => !/^(?:\.git|node_modules)\//u.test(path))
		.sort();
}

export function generatedReadouts(engine: Engine, target: () => string) {
	function at(path: string) {
		return join(target(), path);
	}
	return {
		authSecret: () =>
			Effect.sync(() => /^BETTER_AUTH_SECRET=(?<secret>.*)$/mu.exec(readFileSync(at(".env.local"), "utf8"))?.groups?.secret ?? "none"),
		closingMessage: () => Effect.sync(() => engine.printed.slice(engine.printed.lastIndexOf("Created ")).trimEnd()),
		databaseUrls: (path: string) =>
			Effect.sync(() =>
				Object.fromEntries(
					[...readFileSync(at(path), "utf8").matchAll(/^(?<name>DATABASE_URL|TEST_DATABASE_URL)=(?<url>.*)$/gmu)].map(({ groups }) => [
						groups?.name,
						groups?.url,
					]),
				),
			),
		enclosingCommits: () => commitsIn(engine.root),
		enclosingHook: () => Effect.sync(() => hookAt(join(engine.root, ".git/hooks/pre-commit"))),
		enclosingStaged: () => Effect.map(isolatedGit(engine.root, ["diff", "--cached", "--name-only"]), (result) => lines(result.stdout)),
		filesDifferingFrom: (folder: string) =>
			Effect.sync(() => {
				const here = contents(target());
				const there = contents(join(engine.root, folder));
				return [...here].filter(([path, content]) => there.has(path) && there.get(path) !== content).map(([path]) => path);
			}),
		filesMentioning: (word: string) =>
			Effect.sync(() => appFiles(target()).filter((path) => `${path}\n${readFileSync(at(path), "utf8")}`.toLowerCase().includes(word))),
		filesMissingFrom: (folder: string) =>
			Effect.sync(() => {
				const there = new Set(appFiles(join(engine.root, folder)));
				return appFiles(target()).filter((path) => !there.has(path));
			}),
		filesOnlyIn: (folder: string) =>
			Effect.sync(() => {
				const here = new Set(appFiles(target()));
				const only = appFiles(join(engine.root, folder)).filter((path) => !here.has(path));
				return [...new Set(only.map((path) => /^src\/modules\/[^/]+\//u.exec(path)?.[0] ?? path))];
			}),
		guidanceLink: () => Effect.sync(() => readlinkSync(at("CLAUDE.md"))),
		guideFilesMissing: () =>
			Effect.sync(() => {
				const guide = readFileSync(new URL("../../../../packages/platform/docs/add-a-feature.md", import.meta.url), "utf8");
				const named = [...guide.matchAll(/(?:"#|`src\/)(?<path>(?:client|server|test-support)\/[^"`]+)["`]/gu)].map(
					({ groups }) => `src/${groups?.path}`,
				);
				return named.length === 0 ? "the guide names no file" : named.filter((path) => !existsSync(at(path)));
			}),
		modesOtherThan644: () =>
			Effect.sync(() =>
				Object.fromEntries(
					appFiles(target())
						.map((path) => [path, (statSync(at(path)).mode & 0o777).toString(8)] as const)
						.filter(([, mode]) => mode !== "644"),
				),
			),
		printedCdLeadsTo: () =>
			Effect.gen(function* () {
				const cd = engine.printed.split("\n").find((line) => line.trimStart().startsWith("cd "));
				if (cd === undefined) {
					return "no cd line";
				}
				const moved = yield* runCommand("sh", ["-c", `${cd}\npwd`], { cwd: engine.root });
				return moved.exitCode === 0 ? relative(realpathSync(engine.root), moved.stdout.trim()) : `cd failed: ${moved.stderr.trim()}`;
			}),
		qualityCalls: () =>
			Effect.sync(() =>
				existsSync(at(".git/quality-calls.log")) ? lines(readFileSync(at(".git/quality-calls.log"), "utf8")) : "Quality was never called",
			),
		qualityGateSaw: () =>
			Effect.sync(() =>
				existsSync(at(".git/initial-gate.json"))
					? lines(GateRecord(readFileSync(at(".git/initial-gate.json"), "utf8")).staged)
					: "the gate never ran",
			),
		unusedCode: () =>
			Effect.gen(function* () {
				linkStarterModules(target());
				const quality = fileURLToPath(new URL("../../../quality/src/cli.ts", import.meta.url));
				const lint = ["--conditions=@shivaedev/source", quality, "lint", "--rule", "code/unused"];
				// The modules are links into examples/starter, and an installation would write through them.
				const env = { "pnpm_config_verify_deps_before_run": "false" };
				const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, lint, { cwd: target(), env, extendEnv: true });
				return exitCode === 0 ? [] : lines(`${stdout}\n${stderr}`);
			}),
		workspaceFiles: () =>
			Effect.sync(() =>
				Object.fromEntries(
					appFiles(engine.root)
						.filter((path) => !path.startsWith("bin/"))
						.map((path) => [path, readFileSync(join(engine.root, path), "utf8")]),
				),
			),
	};
}
