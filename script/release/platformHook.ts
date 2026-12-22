import { Effect, Path } from "effect";
import type { ReleaseHook } from "@shivaedev/releases/config.ts";
import { alignStarterCatalog } from "#release/starterCatalog.ts";
import { alignStarterPins } from "#release/starterPins.ts";
import { alignStarterPnpm } from "#release/starterPnpm.ts";
import { alignStarterSkills } from "#release/starterSkills.ts";

export const releasePlatformHook: ReleaseHook = Effect.fn("Release.releasePlatformHook")(function* ({ root, plan }) {
	yield* alignStarterPins(root, plan);
	yield* alignStarterPnpm(root);
	yield* alignStarterCatalog(root);
	// A release hook receives only the file system, and the release tooling runs on POSIX paths.
	yield* alignStarterSkills(root).pipe(Effect.provide(Path.layer));
});
