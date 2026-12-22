import process from "node:process";
import { fileURLToPath } from "node:url";
import { Deferred, Effect, Exit, Fiber, Scope, Stream } from "effect";
import { McpClient, type McpProtocol } from "effect/ai";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

export type Protocol = typeof McpProtocol.v2025_11_25 | typeof McpProtocol.v2026_07_28;

export function programCommand(script: "failingProgram.ts" | "program.ts", ...parameters: readonly string[]) {
	return [process.execPath, ["--conditions=@shivaedev/source", fileURLToPath(new URL(script, import.meta.url)), ...parameters]] as const;
}

// The kit reads stderr to its end itself and keeps a copy of what the client reads from stdout, so stories see each stream whole.
export const spawnProgram = Effect.fnUntraced(function* (protocol: Protocol, directory: string) {
	const storyScope = yield* Effect.scope;
	const scope = yield* Scope.make();
	yield* Effect.addFinalizer(() => Scope.close(scope, Exit.void));
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const spawned = yield* Deferred.make<{ readonly child: ChildProcessSpawner.ChildProcessHandle; readonly stderr: Fiber.Fiber<string, unknown> }>();
	const stdoutRead: Uint8Array[] = [];
	const observed = ChildProcessSpawner.make((command) =>
		spawner.spawn(command).pipe(
			Effect.tap((handle) =>
				Stream.mkString(Stream.decodeText(handle.stderr)).pipe(
					Effect.forkIn(storyScope),
					Effect.flatMap((reader) => Deferred.succeed(spawned, { child: handle, stderr: reader })),
				),
			),
			Effect.map((handle) =>
				ChildProcessSpawner.makeHandle({
					...handle,
					stderr: Stream.empty,
					stdout: Stream.tap(handle.stdout, (chunk) => Effect.sync(() => stdoutRead.push(chunk))),
				}),
			),
		),
	);
	const client = yield* McpClient.make({ name: "Story client", version: "1" }).pipe(
		Effect.provideServiceEffect(
			McpClient.Transport,
			McpClient.stdio({ command: ChildProcess.make(...programCommand("program.ts", directory)), protocol }),
		),
		Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, observed),
		Effect.provideService(Scope.Scope, scope),
	);
	const { child, stderr } = yield* Deferred.await(spawned);
	return {
		client,
		close: Scope.close(scope, Exit.void),
		exitCode: child.exitCode,
		stderr: Fiber.join(stderr),
		stdout: () => Buffer.concat(stdoutRead).toString("utf8"),
	};
});
