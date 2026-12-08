import { Deferred, Effect, Fiber, Stream } from "effect";
import { type RunningCommand, startCommand } from "@shivaedev/command/runCommand.ts";

const listening = Effect.fnUntraced(function* (server: RunningCommand) {
	const address = yield* Deferred.make<string>();
	let output = "";
	const read = yield* Effect.forkScoped(
		Stream.runForEach(Stream.merge(server.stdout, server.stderr), (line) => {
			output += `${line}\n`;
			const match = /http:\/\/127\.0\.0\.1:\d+/u.exec(line);
			return match === null ? Effect.void : Deferred.succeed(address, match[0]);
		}),
	);
	const exited = Effect.flatMap(server.exitCode, (code) =>
		Effect.andThen(
			Fiber.await(read),
			Effect.suspend(() => Effect.fail(new Error(`Server exited ${code}: ${output}`))),
		),
	);
	return yield* Effect.raceFirst(Deferred.await(address), exited).pipe(
		Effect.timeoutOrElse({ duration: "15 seconds", orElse: () => Effect.suspend(() => Effect.fail(new Error(`Server did not listen: ${output}`))) }),
	);
});

async function serves(url: string, expected: string, signal: AbortSignal): Promise<void> {
	const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]) });
	if (!(response.ok && (await response.text()).includes(expected))) {
		throw new Error(`${url} did not serve ${expected}`);
	}
}

export function checkServer(cwd: string, bin: string, args: readonly string[], pages: Readonly<Record<string, string>>) {
	return Effect.scoped(
		Effect.gen(function* () {
			const address = yield* listening(yield* startCommand(bin, args, { cwd, forceKillAfter: "5 seconds" }));
			for (const [path, expected] of Object.entries(pages)) {
				yield* Effect.tryPromise({
					catch: (cause) => new Error(`Packed server request failed: ${path}`, { cause }),
					try: (signal) => serves(`${address}${path}`, expected, signal),
				});
			}
		}),
	);
}
