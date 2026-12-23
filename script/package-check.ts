import { resolve } from "node:path";
import { Effect, FileSystem, Option } from "effect";
import { Flag } from "effect/cli";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { checkArchives, prepareArchives, verifyArchives, workspaceArchives } from "#package-check/archives.ts";
import { checkConsumers } from "#package-check/consumers.ts";

defineScript(import.meta, {
	args: { archives: Flag.String("archives").pipe(Flag.optional), prepare: Flag.String("prepare").pipe(Flag.optional) },
	run: (args) =>
		Effect.gen(function* () {
			const shared = Option.getOrUndefined(args.archives);
			const prepared = Option.getOrUndefined(args.prepare);
			const root = resolve(".");
			const fs = yield* FileSystem.FileSystem;
			const temporary = yield* fs.makeTempDirectoryScoped({ prefix: "platform-packages-" });
			const archives = resolve(prepared ?? shared ?? temporary);
			const packages = yield* workspaceArchives(root, archives);
			if (shared === undefined) {
				yield* prepareArchives(packages, archives);
			} else {
				yield* verifyArchives(packages, archives);
			}
			if (prepared === undefined) {
				yield* checkArchives(packages);
				yield* checkConsumers(root, packages, temporary);
			}
		}).pipe(Effect.provide(Compiler.layer)),
});
