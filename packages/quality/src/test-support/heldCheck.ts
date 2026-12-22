import { createRequire } from "node:module";
import process from "node:process";
import { type Cause, Effect, Fiber, type PlatformError, Queue, Stream } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { type CommandResult, startCommand } from "@shivaedev/command/runCommand.ts";
import { closedWith } from "#test/cliAnswers.ts";
import { isolatedEnvironment } from "#testing/adapters/git.ts";

const require = createRequire(import.meta.url);

// The hook runs in its own process so it can be killed; it reports Biome's launch over the channel, which the story reads to its end so the channel stays open for its answer, and waits for the story to let Biome run.
const SCRIPT = `
import { Socket } from "node:net";
import process from "node:process";
import { Effect } from ${JSON.stringify(require.resolve("effect"))};
import { ChildProcessSpawner } from ${JSON.stringify(require.resolve("effect/process"))};
import { preCommitHook } from ${JSON.stringify(new URL("../hooks/preCommit.ts", import.meta.url).href)};
import { exitCode, explained } from ${JSON.stringify(new URL("../adapters/runMain.ts", import.meta.url).href)};
import { services } from ${JSON.stringify(new URL("../services.ts", import.meta.url).href)};
const channel = new Socket({ fd: 3, readable: true, writable: true });
channel.setEncoding("utf8");
let held = false;
const program = Effect.gen(function* () {
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const holding = ChildProcessSpawner.ChildProcessSpawner.of({
		...spawner,
		spawn: command => Effect.gen(function* () {
			if (!held && command._tag === "StandardCommand" && command.args.some(arg => typeof arg === "string" && arg.endsWith("/biome/bin/biome"))) {
				held = true;
				channel.write("biome\\n");
				yield* Effect.promise(() => new Promise(resolve => channel.once("data", resolve)));
			}
			return yield* spawner.spawn(command);
		})
	});
	return yield* preCommitHook(process.cwd(), undefined).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, holding));
});
const exit = await Effect.runPromiseExit(explained(program).pipe(Effect.provide(services)));
channel.destroy();
process.exitCode = exitCode(exit);
`;

export interface HeldHook {
	readonly kill: Effect.Effect<void, PlatformError.PlatformError>;
	readonly resume: Effect.Effect<void>;
}

function textOf(lines: Iterable<string>): string {
	return Array.from(lines, (line) => `${line}\n`).join("");
}

export const heldCheck = Effect.fn("HeldCheck.heldCheck")(function* <E>(
	root: string,
	whileBiomeHeld: (hook: HeldHook) => Effect.Effect<void, E>,
): Effect.fn.Return<CommandResult, E | PlatformError.PlatformError, ChildProcessSpawner.ChildProcessSpawner> {
	return yield* Effect.scoped(
		Effect.gen(function* () {
			const outgoing = yield* Queue.unbounded<string, Cause.Done>();
			const child = yield* startCommand(process.execPath, ["--conditions=@shivaedev/source", "--input-type=module", "--eval", SCRIPT], {
				channel: Stream.fromQueue(outgoing),
				cwd: root,
				env: isolatedEnvironment(root),
			});
			const killed = { done: false };
			const hook: HeldHook = {
				kill: Effect.suspend(() => {
					killed.done = true;
					return child.kill("SIGKILL");
				}),
				resume: Effect.asVoid(Queue.offer(outgoing, "continue\n")),
			};
			const stdout = yield* Effect.forkScoped(Stream.runCollect(child.stdout));
			const stderr = yield* Effect.forkScoped(Stream.runCollect(child.stderr));
			const held = yield* Effect.forkScoped(Stream.runForEach(child.channel, () => whileBiomeHeld(hook)));
			const ended = yield* Effect.exit(child.exitCode);
			yield* Fiber.join(held);
			// effect/process fails the exit code of a child that a signal ended, so a hook the story killed reports the shell's code for that signal.
			const exitCode = ended._tag === "Success" || !killed.done ? yield* ended : closedWith(null, "SIGKILL");
			return { exitCode, stderr: textOf(yield* Fiber.join(stderr)), stdout: textOf(yield* Fiber.join(stdout)) };
		}),
	);
});
