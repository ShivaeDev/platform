import { join, resolve } from "node:path";
import { Effect, FileSystem } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { compilerOptions } from "#package-check/consumer.ts";
import { requireThat, writeJson } from "#package-check/io.ts";
import { writeFixtures } from "#package-check/writeFixtures.ts";

const FIXTURES = "script/package-check/fixtures";

// The packed check types these fixtures against the archives, but only in the merge queue. The sources show a changed export before that.
const program = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const root = resolve(".");
	const directory = join(root, ".ci");
	yield* fs.makeDirectory(directory, { recursive: true });
	const consumers = yield* fs.makeTempDirectoryScoped({ directory, prefix: "fixtures-" });
	for (const name of yield* fs.readDirectory(join(root, FIXTURES))) {
		const consumer = join(consumers, name);
		yield* fs.makeDirectory(consumer);
		yield* fs.symlink(join(root, "packages", name, "node_modules"), join(consumer, "node_modules"));
		yield* writeFixtures(root, { directory: join(root, "packages", name) }, consumer);
	}
	yield* writeJson(join(consumers, "tsconfig.json"), {
		compilerOptions: { ...compilerOptions, customConditions: ["@shivaedev/source"] },
		include: ["*/*.ts"],
	});
	const { exitCode, stdout } = yield* runCommand(join(root, "node_modules/.bin/tsc"), ["--project", "."], { cwd: consumers });
	yield* requireThat(
		exitCode === 0,
		`The packed check's fixtures in ${FIXTURES} no longer match the packages. Change each fixture together with the export it uses:\n${stdout}`,
	);
});

defineScript(import.meta, { run: () => program.pipe(Effect.provide(Compiler.layer)) });
