import { Deferred, Effect, Predicate } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { qualityLifecycle, startQuality } from "#test/qualityLifecycle.ts";

export const biomeRunning = qualityLifecycle.trait(
	"running",
	"the author runs quality lint, and Biome has started checking with quality's cached Biome config and does not finish",
	function* (engine) {
		const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
		const held = ChildProcessSpawner.ChildProcessSpawner.of({
			...spawner,
			spawn: (command) =>
				Effect.gen(function* () {
					const child = yield* spawner.spawn(command);
					const args = command._tag === "StandardCommand" ? command.args.filter(Predicate.isString) : [];
					if (!(args.includes("check") && args.some((arg) => arg.endsWith("/biome/bin/biome")))) {
						return child;
					}
					const configArgument = args.find((arg) => arg.startsWith("--config-path="));
					if (configArgument === undefined) {
						return yield* Effect.die(new Error("Biome started without quality's cached config"));
					}
					yield* Deferred.succeed(engine.started, { child, path: configArgument.slice("--config-path=".length) });
					return yield* Effect.never;
				}),
		});
		engine.fiber = yield* startQuality(engine, held);
		yield* Deferred.await(engine.started);
	},
);
