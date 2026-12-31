import { createRequire } from "node:module";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path, type PlatformError } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { compilerTimings, TIMINGS_FOLDER } from "#test/compilerTimings.ts";

const PACKAGE = fileURLToPath(new URL("../..", import.meta.url));

// The packages a fixture project imports, linked from this package's own install so they resolve as an application's do.
const LINKED = {
	"@effect/atom-react": createRequire(import.meta.url).resolve("@effect/atom-react/package.json"),
	"@shivaedev/admin": createRequire(import.meta.url).resolve("@shivaedev/admin/package.json"),
	"@shivaedev/build": createRequire(import.meta.url).resolve("@shivaedev/build/package.json"),
	"@shivaedev/changes": createRequire(import.meta.url).resolve("@shivaedev/changes/package.json"),
	"@shivaedev/client": createRequire(import.meta.url).resolve("@shivaedev/client/package.json"),
	"@shivaedev/contract": createRequire(import.meta.url).resolve("@shivaedev/contract/package.json"),
	"@shivaedev/errors": createRequire(import.meta.url).resolve("@shivaedev/errors/package.json"),
	"@shivaedev/quality": createRequire(import.meta.url).resolve("@shivaedev/quality/package.json"),
	"@shivaedev/react": createRequire(import.meta.url).resolve("@shivaedev/react/package.json"),
	"@shivaedev/server": createRequire(import.meta.url).resolve("@shivaedev/server/package.json"),
	"@shivaedev/sql": createRequire(import.meta.url).resolve("@shivaedev/sql/package.json"),
	"@shivaedev/test-story": createRequire(import.meta.url).resolve("@shivaedev/test-story/package.json"),
	"@tanstack/react-router": createRequire(import.meta.url).resolve("@tanstack/react-router/package.json"),
	effect: createRequire(import.meta.url).resolve("effect/package.json"),
	react: createRequire(import.meta.url).resolve("react/package.json"),
	"react-dom": createRequire(import.meta.url).resolve("react-dom/package.json"),
	tailwindcss: createRequire(import.meta.url).resolve("tailwindcss/package.json"),
	vitest: createRequire(import.meta.url).resolve("vitest/package.json"),
} as const;

const MANIFEST = { imports: { "#*": "./src/*" }, name: "fixture-app", private: true, type: "module" };

export const TSCONFIG = {
	compilerOptions: { customConditions: ["@shivaedev/source"], types: [] },
	extends: "@shivaedev/quality/tsconfig/base.json",
	include: ["src"],
};

const linked = Effect.fn("BuildStory.linked")(function* (folder: string, name: string, manifest: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* fs.makeDirectory(path.dirname(path.join(folder, "node_modules", name)), { recursive: true });
	yield* fs.symlink(path.dirname(manifest), path.join(folder, "node_modules", name));
});

export const emptyProject = Effect.fn("BuildStory.emptyProject")(function* () {
	const fs = yield* FileSystem.FileSystem;
	return yield* projectIn(yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "build-story-" })));
});

export const projectIn = Effect.fn("BuildStory.projectIn")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* fs.makeDirectory(root, { recursive: true });
	yield* fs.writeFileString(path.join(root, "package.json"), `${JSON.stringify(MANIFEST, undefined, "\t")}\n`);
	yield* fs.writeFileString(path.join(root, "tsconfig.json"), `${JSON.stringify(TSCONFIG, undefined, "\t")}\n`);
	for (const [name, manifest] of Object.entries(LINKED)) {
		yield* linked(root, name, manifest);
	}
	return root;
});

export const writeFiles = Effect.fn("BuildStory.writeFiles")(function* (root: string, files: Readonly<Record<string, string>>) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (const [file, text] of Object.entries(files)) {
		yield* fs.makeDirectory(path.dirname(path.join(root, file)), { recursive: true });
		yield* fs.writeFileString(path.join(root, file), text);
	}
});

const filesUnder = Effect.fn("BuildStory.filesUnder")(function* (
	root: string,
	directory: string,
): Effect.fn.Return<readonly (readonly [string, string])[], PlatformError.PlatformError, FileSystem.FileSystem | Path.Path> {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const full = path.join(root, directory);
	if (!(yield* fs.exists(full))) {
		return [];
	}
	const entries = (yield* fs.readDirectory(full)).filter((entry) => entry !== "node_modules").sort();
	const found = yield* Effect.forEach(entries, (entry) =>
		Effect.flatMap(fs.stat(path.join(full, entry)), (info) =>
			info.type === "Directory"
				? filesUnder(root, path.join(directory, entry))
				: Effect.map(fs.readFileString(path.join(full, entry)), (text) => [[path.join(directory, entry), text] as const]),
		),
	);
	return found.flat();
});

const generatedFor = new Map<string, Readonly<Record<string, string>>>();

// What generate writes depends only on the project's files, not on its folder: the first story of a worker that needs a project
// generated pays for the program, and later stories copy what it wrote.
export const generatedOncePerWorker = Effect.fn("BuildStory.generatedOncePerWorker")(function* <E, R>(
	root: string,
	generate: Effect.Effect<unknown, E, R>,
) {
	const key = JSON.stringify(yield* filesUnder(root, ""));
	const known = generatedFor.get(key);
	if (known !== undefined) {
		return yield* writeFiles(root, known);
	}
	yield* generate;
	const written = [...(yield* filesUnder(root, "src/generated")), ...(yield* filesUnder(root, "node_modules/.cache/@shivaedev/build"))];
	generatedFor.set(key, Object.fromEntries(written));
});

const runIn = Effect.fn("BuildStory.runIn")(function* (
	root: string,
	executable: string,
	args: readonly string[],
	env: Readonly<Record<string, string>> = {},
) {
	const { exitCode, stderr, stdout } = yield* runCommand(executable, args, { cwd: root, env, extendEnv: true });
	return { code: exitCode, stderr: stderr.trim(), stdout: stdout.trim() };
});

export const typeCheck = Effect.fn("BuildStory.typeCheck")(function* (root: string) {
	const { code, stderr, stdout } = yield* runIn(root, `${PACKAGE}node_modules/.bin/tsc`, ["--noEmit", "--pretty", "false", "-p", "tsconfig.json"]);
	const output = `${stdout}${stderr}`.trim();
	return code === 0 && output === "" ? "compiles cleanly" : output;
});

export const fromSource = Effect.fn("BuildStory.fromSource")(function* (root: string, args: readonly string[]) {
	const { compilersEnded, folder } = yield* compilerTimings();
	const command = ["--conditions=@shivaedev/source", `${PACKAGE}src/cli.ts`, ...args];
	const { code, stderr, stdout } = yield* runIn(root, process.execPath, command, { [TIMINGS_FOLDER]: folder });
	return { code, compilers: yield* compilersEnded, printed: stdout.split("\n"), problems: stderr.split("\n") };
});

interface VitestReport {
	readonly testResults?: readonly { readonly assertionResults: readonly { readonly status: string; readonly title: string }[] }[];
}

export const vitestRun = Effect.fn("BuildStory.vitestRun")(function* (root: string, config: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const vitest = path.join(path.dirname(createRequire(import.meta.url).resolve("vitest/package.json")), "vitest.mjs");
	const output = path.join(yield* fs.makeTempDirectoryScoped({ prefix: "vitest-report-" }), "report.json");
	const { code, stderr, stdout } = yield* runIn(root, process.execPath, [
		"--conditions=@shivaedev/source",
		vitest,
		"run",
		`--config=${config}`,
		"--reporter=default",
		"--reporter=json",
		`--outputFile.json=${output}`,
	]);
	const report: VitestReport = (yield* fs.exists(output)) ? JSON.parse(yield* fs.readFileString(output)) : {};
	const ran = (report.testResults ?? [])
		.flatMap(({ assertionResults }) => assertionResults.map(({ status, title }) => `${title}: ${status}`))
		.toSorted();
	return code === 0 ? { ran } : { failed: `${stdout}\n${stderr}`.trim(), ran };
});
