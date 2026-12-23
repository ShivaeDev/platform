import { createRequire } from "node:module";
import { basename, dirname, join, posix } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { Effect, FileSystem } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { declaredEntries, knipConfiguration } from "#adapters/knip/configuration.ts";
import { knipReport } from "#adapters/knip/report.ts";
import { childStarted } from "#engine/childStarted.ts";
import { ignoredModules } from "#imports/graph.ts";
import { programmaticBuilds } from "#inventory/programmaticBuilds.ts";
import { toolOwnedFiles } from "#inventory/toolOwnedFiles.ts";
import { walk } from "#inventory/walk.ts";
import { entryPointFindings } from "#knip/entryPointFindings.ts";
import { KNIP_ISSUES } from "#knip/findings.ts";
import { sourceConfig } from "#knip/sourceConfig.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import type { RuleInputs } from "#rule.ts";

const API = createRequire(import.meta.url).resolve("knip");
const BIN = join(dirname(API), "..", "bin", "knip.js");
const PUBLISHED_TYPES = join(dirname(API), "typescript", "get-published-type-dependencies.js");
// Initialize the loader in isolation, then evaluate application configs from their checkout. Knip also counts what a package's built declarations import as used, with no setting against it, so the hook empties that reader; written declarations are entries already.
const LAUNCH = `
const [api, entry, root, publishedTypes] = process.argv.splice(1, 4);
const source = "export const createPublishedTypeDependencyAnalyzer = () => () => [];";
require("node:module").registerHooks({
	load: (url, context, next) => (url === publishedTypes ? { format: "module", shortCircuit: true, source } : next(url, context)),
});
import(api).then(() => { process.chdir(root); return import(entry); })
.catch(error => { console.error(error); process.exitCode = 1; });
`;
export const runKnip = Effect.fn("Knip.runKnip")(function* (inputs: RuleInputs) {
	if ((yield* readPackageManifest(inputs.readText, "package.json")) === undefined) {
		return [];
	}
	const files = [...(yield* toolOwnedFiles(inputs.root, yield* walk(inputs.root))), ...(yield* ignoredModules(inputs))];
	const builds = yield* programmaticBuilds(inputs);
	const declared = declaredEntries(inputs);
	const configuration = yield* knipConfiguration(inputs, files, builds, declared);
	const checked = new Set([
		...inputs.files,
		...declared,
		"pnpm-workspace.yaml",
		...Object.keys(configuration.workspaces).map((directory) => posix.join(directory, "package.json")),
	]);
	const findings = yield* Effect.scoped(
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const temporary = yield* fs.makeTempDirectoryScoped({ prefix: "quality-knip-" });
			const config = join(temporary, "knip.json");
			yield* fs.writeFileString(config, JSON.stringify(configuration));
			const tsconfig = yield* sourceConfig(inputs, Object.keys(configuration.workspaces), basename(temporary));
			const cwd = join(inputs.root, posix.dirname(tsconfig), "run");
			const running = yield* startCommand(
				process.execPath,
				[
					"--conditions=@shivaedev/source",
					"--eval",
					LAUNCH,
					pathToFileURL(API).href,
					pathToFileURL(BIN).href,
					inputs.root,
					pathToFileURL(PUBLISHED_TYPES).href,
					"--directory",
					inputs.root,
					"--config",
					config,
					"--tsConfig",
					tsconfig,
					"--reporter",
					"json",
					"--include",
					KNIP_ISSUES.join(","),
					"--no-progress",
				],
				{ cwd, env: { "JITI_TRY_NATIVE": "true" }, extendEnv: true },
			);
			yield* childStarted();
			const { exitCode, stderr, stdout } = yield* running.result;
			const report = knipReport(stdout, stderr, exitCode);
			return report.filter((finding) => checked.has(finding.file));
		}),
	);
	return yield* entryPointFindings(inputs, findings);
});
