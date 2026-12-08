import { createRequire } from "node:module";
import process from "node:process";
import { Effect, Fiber, Option, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";

const require = createRequire(import.meta.url);

export const crashBiome = Effect.fn("BiomeCache.crashBiome")(function* (root: string) {
	const script = `
import process from "node:process";
import { Effect } from ${JSON.stringify(require.resolve("effect"))};
import { ChildProcessSpawner } from ${JSON.stringify(require.resolve("effect/process"))};
import { runBiome } from ${JSON.stringify(new URL("../adapters/biome/run.ts", import.meta.url).href)};
import { services } from ${JSON.stringify(new URL("../adapters/runMain.ts", import.meta.url).href)};
await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const held = ChildProcessSpawner.ChildProcessSpawner.of({
		...spawner,
		spawn: command => Effect.gen(function* () {
			const child = yield* spawner.spawn(command);
			if (command._tag === "StandardCommand" && command.args.some(arg => typeof arg === "string" && arg.endsWith("/biome/bin/biome"))) {
				process.stdout.write("Biome started\\n");
				return yield* Effect.never;
			}
			return child;
		})
	});
	yield* runBiome(${JSON.stringify(root)}, ["check", "src/value.ts"]).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, held));
})).pipe(Effect.provide(services)));
`;
	return yield* Effect.scoped(
		Effect.gen(function* () {
			const child = yield* startCommand(process.execPath, ["--conditions=@shivaedev/source", "--input-type=module", "--eval", script], { cwd: root });
			const stderr = yield* Effect.forkScoped(Stream.runCollect(child.stderr));
			if (Option.isSome(yield* Stream.runHead(child.stdout))) {
				yield* child.kill("SIGKILL");
			}
			const ended = yield* Effect.exit(child.exitCode);
			if (ended._tag === "Success") {
				return yield* Effect.die(new Error(`Child exited ${ended.value}: ${(yield* Fiber.join(stderr)).join("\n")}`));
			}
			// effect/process fails the exit code of a child that a signal ended, and SIGKILL is the only signal sent to it.
			return "SIGKILL";
		}),
	);
});
