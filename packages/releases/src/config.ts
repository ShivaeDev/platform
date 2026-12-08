import type { Effect, FileSystem, PlatformError } from "effect";
import type { ReleaseError } from "#error.ts";
import type { ReleasePlan } from "#model.ts";

export interface HookContext {
	readonly plan: ReleasePlan;
	readonly root: string;
}
export type ReleaseHook = (context: HookContext) => Effect.Effect<void, ReleaseError | PlatformError.PlatformError, FileSystem.FileSystem>;
export interface ChangesetConfig {
	readonly hooks?: readonly ReleaseHook[];
}
export function defineConfig(config: ChangesetConfig): ChangesetConfig {
	return config;
}
