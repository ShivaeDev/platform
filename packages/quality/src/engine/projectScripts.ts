import { Effect, Path } from "effect";
import { SetupFailure } from "#failure.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import { manifestReader } from "#manifestReader.ts";

export interface ProjectScripts {
	readonly manager: string;
	readonly scripts: readonly string[];
}

const MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);

export const projectScripts = Effect.fn("Engine.projectScripts")(function* (root: string, wanted: readonly string[]) {
	const { join } = yield* Path.Path;

	const file = join(root, "package.json");
	const manifest = yield* readPackageManifest(yield* manifestReader(root), file);
	const scripts = wanted.filter((script) => manifest?.scripts?.[script] !== undefined);
	const manager = manifest?.packageManager?.split("@")[0] ?? "npm";
	if (scripts.length > 0 && !MANAGERS.has(manager)) {
		return yield* new SetupFailure({ message: `${file}: unsupported packageManager "${manager}". Use npm, pnpm, yarn or bun.` });
	}
	return { manager, scripts } satisfies ProjectScripts;
});
