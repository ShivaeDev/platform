import { dirname, isAbsolute, relative, resolve } from "node:path";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path } from "effect";
import { parsedArguments } from "#adapters/parsedArguments.ts";
import { postgresTestEnvironment } from "#lib/postgresTestEnvironment.ts";
import { verifyArchives, workspaceArchives } from "#package-check/archives.ts";
import { command, requireThat } from "#package-check/io.ts";
import type { Package } from "#package-check/model.ts";
import { checkStarters } from "#starter-published/check.ts";

const program = Effect.gen(function* () {
	const { values } = yield* parsedArguments({
		options: {
			archives: { type: "string" },
			variant: { type: "string" },
		},
	});
	const fs = yield* FileSystem.FileSystem;
	const root = resolve(yield* (yield* Path.Path).fromFileUrl(new URL("..", import.meta.url)));
	yield* requireThat(
		values.variant === undefined || values.variant === "full" || values.variant === "minimal",
		"The starter variant must be full or minimal.",
	);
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
	if (values.archives !== undefined) {
		const archives = resolve(root, values.archives);
		packages = yield* workspaceArchives(root, archives);
		yield* verifyArchives(packages, archives);
	}
	const { TEST_DATABASE_URL: database } = yield* postgresTestEnvironment;
	const variants = values.variant === undefined ? [false, true] : [values.variant === "minimal"];
	yield* checkStarters(root, temporary, packages, database, variants);
	yield* Effect.log("Packed starter passed quality lint, typecheck, build and real PostgreSQL/authenticated HTTP round trips.");
});

NodeRuntime.runMain(program.pipe(Effect.scoped, Effect.provide(NodeServices.layer)));
