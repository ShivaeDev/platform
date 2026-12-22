import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Deferred, Effect, Fiber, Option, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";

export interface DevelopmentServerOptions {
	readonly configFile?: string;
	readonly onOutput?: (source: "stdout" | "stderr", line: string) => void;
}

export const developmentServer = Effect.fn("AppStory.developmentServer")(function* (target: string, options: DevelopmentServerOptions = {}) {
	return yield* Effect.gen(function* () {
		const child = yield* startCommand(
			process.execPath,
			["--conditions=@shivaedev/source", fileURLToPath(new URL("./developmentServerChild.ts", import.meta.url)), target, options.configFile ?? ""],
			// The child reports its address on descriptor 3 and reads nothing from it.
			{ channel: Stream.never },
		);
		const stopped = yield* Deferred.make<void>();
		yield* child.exitCode.pipe(Effect.exit, Effect.andThen(Deferred.succeed(stopped, undefined)), Effect.forkScoped);
		const isRunning = Effect.map(Deferred.isDone(stopped), (done) => !done);
		const printed: string[] = [];
		function reads(source: "stdout" | "stderr") {
			return child[source].pipe(
				Stream.runForEach((line) =>
					Effect.sync(() => {
						printed.push(line);
						options.onOutput?.(source, line);
					}),
				),
				Effect.forkScoped,
			);
		}
		const output = yield* reads("stdout");
		const errors = yield* reads("stderr");
		// Vite can outlive server.close(); terminate its process before interrupting the output readers.
		yield* Effect.addFinalizer(() =>
			Effect.gen(function* () {
				if (yield* isRunning) {
					yield* child.kill();
				}
				yield* Fiber.join(output);
				yield* Fiber.join(errors);
			}).pipe(Effect.orDie),
		);
		const address = yield* Stream.runHead(child.channel);
		if (Option.isNone(address)) {
			// A server that is still alive here lost only its channel, and then its end names our SIGTERM.
			yield* Effect.ignore(child.kill());
			const ended = yield* Effect.match(child.exitCode, { onFailure: (error) => error.message, onSuccess: (code) => `exit code ${code}` });
			yield* Fiber.join(output);
			yield* Fiber.join(errors);
			return yield* Effect.die(`The development server ended before it listened: ${ended}\n${printed.join("\n")}`);
		}
		return { isRunning, url: new URL(address.value).origin };
	}).pipe(Effect.provide(NodeServices.layer));
});
