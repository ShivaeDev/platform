import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { packedWorkspace } from "#packedWorkspace.ts";
import { withTarballOverrides } from "#withTarballOverrides.ts";

const HOIST = /^publicHoistPattern:.*\n/mu;

export const consumerWorkspace = Effect.fn("Packed.consumerWorkspace")(function* (root: string, tarballs: Readonly<Record<string, string>>) {
	const fs = yield* FileSystem.FileSystem;
	// Published consumers must work without the workspace's source conditions, and resolve their declared dependencies alone.
	const workspace = (yield* fs.readFileString(join(root, "pnpm-workspace.yaml"))).replace(/^nodeOptions:.*\n/mu, "").replace(HOIST, "");
	return withTarballOverrides(packedWorkspace(workspace), tarballs);
});
