import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { postgresTestEnvironment } from "#lib/postgresTestEnvironment.ts";
import type { Entry } from "#package-check/exports.ts";
import { command } from "#package-check/io.ts";

const SCRIPT = "every-export.mjs";

export const checkRuntimeExports = Effect.fn("Packed.checkRuntimeExports")(function* (
	consumer: string,
	entries: readonly Entry[],
	blocked: readonly string[],
) {
	const fs = yield* FileSystem.FileSystem;
	const environment = yield* postgresTestEnvironment;
	// A package can have more exports than fit on a command line.
	yield* fs.writeFileString(
		join(consumer, SCRIPT),
		[
			'import assert from "node:assert/strict";',
			...entries
				.filter((entry) => !entry.json)
				.map(({ specifier }) => {
					const name = JSON.stringify(specifier);
					return `assert.match(import.meta.resolve(${name}), /\\/dist\\/.*\\.js$/, ${name});\nawait import(${name});`;
				}),
			...blocked.map((specifier) => {
				const name = JSON.stringify(specifier);
				return `await assert.rejects(import(${name}), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" }, ${name});`;
			}),
		].join("\n"),
	);
	yield* command(consumer, "env", [
		"-u",
		"NODE_OPTIONS",
		...Object.entries(environment).map(([name, value]) => `${name}=${value}`),
		"node",
		"--conditions=source",
		SCRIPT,
	]);
});
