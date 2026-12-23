import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import type { Scenario } from "#package-check/scenarios.ts";
import { packedWorkspace } from "#packedWorkspace.ts";
import { withTarballOverrides } from "#withTarballOverrides.ts";

const HOIST = /^publicHoistPattern:.*\n/mu;

const HOIST_PIECES = 'publicHoistPattern: ["@shivaedev/*"]\n';

export const consumerWorkspace = Effect.fn("Packed.consumerWorkspace")(function* (
	root: string,
	tarballs: Readonly<Record<string, string>>,
	shell?: Scenario["shell"],
) {
	const fs = yield* FileSystem.FileSystem;
	// Published consumers must work without the workspace's source conditions.
	let workspace = (yield* fs.readFileString(join(root, "pnpm-workspace.yaml"))).replace(/^nodeOptions:.*\n/mu, "").replace(HOIST, "");
	// Only an application on the platform shell relies on hoisting; every other consumer resolves its declared dependencies alone.
	if (shell === "hoisted") {
		workspace = `${HOIST_PIECES}${workspace}`;
	}
	return withTarballOverrides(packedWorkspace(workspace), tarballs);
});
