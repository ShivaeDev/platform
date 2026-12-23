import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import type { Package } from "#package-check/model.ts";
import { packedWorkspace } from "#packedWorkspace.ts";
import { withTarballOverrides } from "#withTarballOverrides.ts";

// The consumers replace the workspace's packages. They must work without its source conditions, and resolve their declared dependencies alone.
const REPLACED = /^(?:nodeOptions|publicHoistPattern|packages):.*\n(?:[ \t]+.*\n)*/gmu;

// With one shared lockfile pnpm would link an optional peer that another consumer installs, so each consumer keeps its own.
const OWN_INSTALLS = 'packages: ["*"]\nsharedWorkspaceLockfile: false\n';

export const consumerWorkspace = Effect.fn("Packed.consumerWorkspace")(function* (root: string, packages: readonly Package[]) {
	const fs = yield* FileSystem.FileSystem;
	const workspace = (yield* fs.readFileString(join(root, "pnpm-workspace.yaml"))).replace(REPLACED, "");
	return withTarballOverrides(
		packedWorkspace(`${OWN_INSTALLS}${workspace}`),
		Object.fromEntries(packages.map(({ manifest, tarball }) => [manifest.name, tarball])),
	);
});
