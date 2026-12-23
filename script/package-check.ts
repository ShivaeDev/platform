import { resolve } from "node:path";
import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Layer } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { parsedArguments } from "#adapters/parsedArguments.ts";
import { checkArchives, prepareArchives, verifyArchives, workspaceArchives } from "#package-check/archives.ts";
import { checkConsumers } from "#package-check/consumers.ts";

const program = Effect.gen(function* () {
	const { values } = yield* parsedArguments({ options: { archives: { type: "string" }, prepare: { type: "string" } } });
	const root = process.cwd();
	const fs = yield* FileSystem.FileSystem;
	const temporary = yield* fs.makeTempDirectoryScoped({ prefix: "platform-packages-" });
	const archives = resolve(values.prepare ?? values.archives ?? temporary);
	const packages = yield* workspaceArchives(root, archives);
	if (values.archives === undefined) {
		yield* prepareArchives(packages, archives);
	} else {
		yield* verifyArchives(packages, archives);
	}
	if (values.prepare === undefined) {
		yield* checkArchives(packages);
		yield* checkConsumers(root, packages, temporary);
	}
});
NodeRuntime.runMain(program.pipe(Effect.scoped, Effect.provide(Layer.provideMerge(Compiler.layer, NodeServices.layer))));
