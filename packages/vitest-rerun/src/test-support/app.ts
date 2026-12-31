import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Config, Effect, FileSystem, Stream } from "effect";
import type { TestUserConfig } from "vitest/config";
import { startCommand } from "@shivaedev/command/runCommand.ts";

const CLI = fileURLToPath(import.meta.resolve("#cli.ts"));
const QUALITY = fileURLToPath(import.meta.resolve("@shivaedev/quality/cli.ts"));
const SOURCE = "--conditions=@shivaedev/source";
const PASSING_STEP = 'node --eval ""';

export const ATTEMPTS = "attempts.txt";
export const RAN = "ran.txt";
export const SUMMARY = "summary.md";

// Vitest loads the config once for each attempt and again for each project, so the first load of a process numbers the attempt.
function configFile(test: TestUserConfig): string {
	return `import { appendFileSync, readFileSync } from 'node:fs';

if (process.env.ATTEMPT === undefined) {
	const variables = ['NODE_ENV', 'TEST', 'VITEST'];
	appendFileSync('${ATTEMPTS}', JSON.stringify(Object.fromEntries(variables.map((name) => [name, process.env[name] ?? 'unset']))) + '\\n');
	process.env.ATTEMPT = String(readFileSync('${ATTEMPTS}', 'utf8').trim().split('\\n').length);
}

export default { cacheDir: '.vite', test: ${JSON.stringify(test)} };
`;
}

const RECORD_EACH_TEST = `import { appendFileSync } from 'node:fs';

beforeEach(({ task }) => {
	appendFileSync('${RAN}', [process.env.ATTEMPT, task.file.projectName, task.fullName].join('\\t') + '\\n');
});
`;

export const createApp = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const env: Record<string, string> = {};
	const runs: { readonly exitCode: number; readonly output: string }[] = [];
	const test: TestUserConfig = { globals: true, include: ["*.spec.ts"], setupFiles: ["record.ts"] };
	const app = { directory: yield* fs.makeTempDirectoryScoped({ prefix: "vitest-rerun-app-" }), env, runs, test };
	writeFile(app, "record.ts", RECORD_EACH_TEST);
	return app;
});

export type App = Effect.Success<typeof createApp>;

export function writeFile(app: Pick<App, "directory">, path: string, contents: string): void {
	writeFileSync(join(app.directory, path), contents);
}

export function readFile(app: App, path: string): string | undefined {
	const file = join(app.directory, path);
	return existsSync(file) ? readFileSync(file, "utf8") : undefined;
}

export function listFiles(app: App): readonly string[] {
	return readdirSync(app.directory, { encoding: "utf8", recursive: true });
}

const spawn = Effect.fn("RerunApp.spawn")(function* (app: App, args: readonly string[]) {
	writeFile(app, "vitest.config.mts", configFile(app.test));
	const child = yield* startCommand(process.execPath, [SOURCE, ...args], {
		cwd: app.directory,
		env: {
			"GITHUB_STEP_SUMMARY": join(app.directory, SUMMARY),
			"HEAVY_PROCESS_LOCK": join(app.directory, "heavy.lock"),
			"NO_COLOR": "1",
			"PATH": yield* Config.String("PATH"),
			...app.env,
		},
	});
	const lines = yield* Stream.runCollect(Stream.merge(child.stdout, child.stderr));
	app.runs.push({ exitCode: yield* child.exitCode, output: lines.join("\n") });
}, Effect.scoped);

export function runRerun(app: App, args: readonly string[]) {
	return spawn(app, [CLI, ...args]);
}

export function runCi(app: App, testArguments: string) {
	const test = `node ${SOURCE} ${JSON.stringify(CLI)} ${testArguments}`;
	const scripts = { build: PASSING_STEP, lint: PASSING_STEP, test, typecheck: PASSING_STEP };
	writeFile(app, "package.json", JSON.stringify({ private: true, scripts, type: "module" }));
	return spawn(app, [QUALITY, "ci", "--coverage"]);
}
