import { NodeServices } from "@effect/platform-node";
import { Config, Effect, FileSystem, Layer } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { rewriteCommand } from "@shivaedev/test-kits/process/commands.ts";

// A developer's global pnpm config, ~/.npmrc or npm token overrides the fixture's .npmrc, and a release story then publishes to real npm.
export const isolatedTools = Layer.effect(
	ChildProcessSpawner.ChildProcessSpawner,
	Effect.gen(function* () {
		const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
		const home = yield* (yield* FileSystem.FileSystem).makeTempDirectoryScoped({ prefix: "release-tools-" });
		// Under an empty home, pnpm would first download the version that the fixture's packageManager pins from real npm.
		const env = {
			"HOME": home,
			"PATH": yield* Config.String("PATH"),
			"pnpm_config_pm_on_fail": "ignore",
			"TMPDIR": home,
			"XDG_CONFIG_HOME": home,
		};
		return ChildProcessSpawner.make((command) => spawner.spawn(rewriteCommand(command, { env })));
	}),
).pipe(Layer.provideMerge(NodeServices.layer));
