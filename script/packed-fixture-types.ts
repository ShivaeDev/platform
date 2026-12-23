import { join } from "node:path";
import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Layer } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { compilerOptions } from "#package-check/consumer.ts";
import { requireThat, writeJson } from "#package-check/io.ts";
import { writeFixtures } from "#package-check/writeFixtures.ts";

const FIXTURES = "script/package-check/fixtures";

// The packed check types these fixtures against the built archives, which only the merge queue has. Typed against the sources, they fail before that.
const program = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const root = process.cwd();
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

NodeRuntime.runMain(program.pipe(Effect.scoped, Effect.provide(Layer.provideMerge(Compiler.layer, NodeServices.layer))));
