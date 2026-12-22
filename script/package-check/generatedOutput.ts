import { join, posix } from "node:path";
import { Effect, FileSystem, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { writeJson } from "#package-check/io.ts";
import type { Package } from "#package-check/model.ts";

const generatorPath = Effect.flatMap(Path.Path, (path) => path.fromFileUrl(new URL("../../packages/build/src/cli.ts", import.meta.url)));
const GENERATED = "src/generated/";
// The generator refuses a defineModule call that takes anything but an object literal, so this finds every module file.
const MODULE_CALL = /\bdefineModule\(\s*\{/u;

const freshRunProblems = Effect.fn("Packed.freshRunProblems")(function* (pkg: Package, folder: string) {
	const fs = yield* FileSystem.FileSystem;
	yield* fs.symlink(join(pkg.directory, "node_modules"), join(folder, "node_modules"));
	yield* writeJson(join(folder, "tsconfig.json"), { extends: join(pkg.directory, "tsconfig.json"), include: ["src"] });
	const { exitCode, stderr, stdout } = yield* runCommand("node", ["--conditions=@shivaedev/source", yield* generatorPath, "generate", "--check"], {
		cwd: folder,
	});
	return exitCode === 0
		? []
		: [`the packed generated files differ from a fresh generate run on the packed sources:\n${stderr.trim() || stdout.trim()}`];
});

// A package that ships defined modules packs src/generated, which Git ignores, so the archive must hold what its sources generate.
export const generatedProblems = Effect.fn("Packed.generatedProblems")(function* (pkg: Package, folder: string, code: ReadonlyMap<string, string>) {
	const generated = [...code.keys()].filter((path) => path.startsWith(GENERATED));
	const definesModule = [...code].some(([path, text]) => path.startsWith("src/") && !path.startsWith(GENERATED) && MODULE_CALL.test(text));
	if (generated.length === 0 && !definesModule) {
		return [];
	}
	const uncompiled = generated
		.map((path) => ({ compiled: posix.join("dist", posix.relative("src", path)).replace(/\.ts$/u, ".js"), path }))
		.filter(({ compiled }) => !code.has(compiled))
		.map(({ compiled, path }) => `packs ${path} without ${compiled}`);
	return [...uncompiled, ...(yield* freshRunProblems(pkg, folder))];
});
