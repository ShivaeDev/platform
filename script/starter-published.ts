import { dirname, isAbsolute, relative, resolve } from "node:path";
import { Effect, FileSystem, Option, Path } from "effect";
import { Flag } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { postgresTestEnvironment } from "#lib/postgresTestEnvironment.ts";
import { verifyArchives, workspaceArchives } from "#package-check/archives.ts";
import { command, requireThat } from "#package-check/io.ts";
import type { Package } from "#package-check/model.ts";
import { checkStarters } from "#starter-published/check.ts";

defineScript(import.meta, {
	args: { archives: Flag.String("archives").pipe(Flag.optional), variant: Flag.Literals("variant", ["full", "minimal"]).pipe(Flag.optional) },
	run: (args) =>
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const root = resolve(yield* (yield* Path.Path).fromFileUrl(new URL("..", import.meta.url)));
			const temporary = yield* fs.makeTempDirectoryScoped({ prefix: "platform-packed-starter-" });
			const repository = dirname((yield* command(root, "git", ["rev-parse", "--path-format=absolute", "--git-common-dir"])).trim());
			for (const workspace of [root, repository]) {
				const location = relative(workspace, temporary);
				yield* requireThat(
					location.startsWith("../") || isAbsolute(location),
					"The packed starter check needs a temporary folder outside the workspace; set TMPDIR.",
				);
			}
			let packages: readonly Package[] = [];
			if (Option.isSome(args.archives)) {
				const archives = resolve(root, args.archives.value);
				packages = yield* workspaceArchives(root, archives);
				yield* verifyArchives(packages, archives);
			}
			const { TEST_DATABASE_URL: database } = yield* postgresTestEnvironment;
			const variants = Option.match(args.variant, { onNone: () => [false, true], onSome: (variant) => [variant === "minimal"] });
			yield* checkStarters(root, temporary, packages, database, variants);
			yield* Effect.log("Packed starter passed quality lint, typecheck, build and real PostgreSQL/authenticated HTTP round trips.");
		}),
});
