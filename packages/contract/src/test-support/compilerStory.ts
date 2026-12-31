import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Context, Effect, FileSystem, Layer } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const cwd = fileURLToPath(new URL("../..", import.meta.url));
const FIXTURES = "src/test-support/fixtures";

function compile(project: string, ...options: readonly string[]) {
	return runCommand(join(cwd, "node_modules", ".bin", "tsc"), ["-p", `${FIXTURES}/${project}`, "--pretty", "false", ...options], { cwd });
}

const compiled = compile("tsconfig.mistakes.json", "--noEmit");

// The stories read one run of the compiler, which takes most of a second.
class Mistakes extends Context.Service<Mistakes, typeof compiled>()("@shivaedev/contract/test/Mistakes") {
	static readonly layer = Layer.effect(Mistakes)(Effect.cached(compiled));
}

// A message belongs to the last entry of the fixture's object that starts at or above its line.
const refusalsIn = Effect.fnUntraced(function* (fixture: string) {
	const { stdout } = yield* yield* Mistakes;
	const lines = (yield* (yield* FileSystem.FileSystem).readFileString(join(cwd, FIXTURES, fixture))).split("\n");
	return stdout.split(/^(?=\S+\(\d+,\d+\): )/mu).flatMap((message) => {
		const { file, line, text = "" } = /^(?<file>\S+)\((?<line>\d+),\d+\): (?<text>.+)/su.exec(message)?.groups ?? {};
		const above = lines.slice(0, Number(line)).findLast((code) => /^\t\w+: \(\)/u.test(code));
		return file === `${FIXTURES}/${fixture}` ? [{ first: text.split("\n")[0], mistake: above?.trim().split(":")[0], text }] : [];
	});
});

export const compilerStory = storyKit({
	create: () => Effect.succeed({}),
	layer: Layer.provideMerge(Mistakes.layer, NodeServices.layer),
	name: "contract compiler",
	stages: [],
	verbs: () => ({
		declarations: Effect.fnUntraced(function* () {
			const fs = yield* FileSystem.FileSystem;
			const output = yield* fs.makeTempDirectoryScoped({ prefix: "contract-" });
			const { stderr, stdout } = yield* compile("tsconfig.json", "--outDir", output);
			return stdout + stderr === "" ? yield* fs.readFileString(join(output, FIXTURES, "valid.d.ts")) : stdout + stderr;
		}),
		refusalsIn,
	}),
});
