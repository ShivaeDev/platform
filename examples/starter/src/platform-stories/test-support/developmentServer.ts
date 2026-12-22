import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Fiber, Option, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";

export const developmentServer = Effect.fn("DevelopmentStory.developmentServer")(function* (target: string) {
	return yield* Effect.gen(function* () {
		const child = yield* startCommand(
			process.execPath,
			["--conditions=@shivaedev/source", fileURLToPath(import.meta.resolve("#platform-stories/test-support/developmentServerChild.ts")), target],
			// The child reports its address on descriptor 3 and reads nothing from it.
			{ channel: Stream.never },
		);
		const printed: string[] = [];
		const output = yield* Stream.merge(child.stdout, child.stderr).pipe(
			Stream.runForEach((line) => Effect.sync(() => printed.push(line))),
			Effect.forkScoped,
		);
		// Vite can outlive server.close(); terminate its process before interrupting the output reader.
		const stop = Effect.gen(function* () {
			if (yield* child.isRunning) {
				yield* child.kill();
			}
			yield* Fiber.join(output);
		}).pipe(Effect.orDie);
		yield* Effect.addFinalizer(() => stop);
		const address = yield* Stream.runHead(child.channel);
		if (Option.isNone(address)) {
			yield* stop;
			const ended = yield* Effect.match(child.exitCode, { onFailure: (error) => error.message, onSuccess: (code) => `exit code ${code}` });
			return yield* Effect.die(`The development server ended before it listened: ${ended}\n${printed.join("\n")}`);
		}
		return { url: new URL(address.value).origin };
	}).pipe(Effect.provide(NodeServices.layer));
});
