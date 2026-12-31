import { Console, Effect, Fiber } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { HeldLock } from "@shivaedev/heavy-lock/HeldLock.ts";
import { withHeavyLock } from "@shivaedev/heavy-lock/withHeavyLock.ts";
import { coverageArgs } from "#adapters/coverageArgs.ts";
import { generateFirst } from "#engine/generateFirst.ts";
import { GateFailed, setupFailure } from "#failure.ts";
import { plural } from "#report/plural.ts";

const TOGETHER = [
	["peers", "check"],
	["run", "lint"],
	["run", "typecheck"],
	["run", "build"],
];

function announce(args: readonly string[]) {
	return Console.log(`quality: running \`pnpm ${args.join(" ")}\``);
}

const step = Effect.fn("Cli.step")(function* (cwd: string, args: readonly string[], inherit: boolean) {
	const { env } = yield* HeldLock;
	const command = `  pnpm ${args.slice(0, 2).join(" ")}`;
	return yield* runCommand("pnpm", args, { cwd, env, extendEnv: true, inherit }).pipe(
		Effect.map(({ exitCode, stderr, stdout }) => ({
			failure: exitCode === 0 ? undefined : `${command} (exit ${exitCode})`,
			output: `${stdout}${stderr}`.trimEnd(),
		})),
		// A step killed for using too much memory has no exit code. Any other error means pnpm did not start, which every later step would repeat.
		Effect.catchIf(
			({ reason }) => reason.method === "exitCode",
			() => Effect.succeed({ failure: `${command} (killed before it exited)`, output: "" }),
		),
	);
});

// The tests take every core there is, so they run alone. The steps before them mostly wait for one core each.
export const ci = Effect.fn("Cli.ci")(
	function* (cwd: string, coverage = false) {
		yield* generateFirst(cwd);
		const failures: (string | undefined)[] = [];
		const running = yield* Effect.forEach(TOGETHER, (args) => Effect.map(Effect.forkScoped(step(cwd, args, false)), (fiber) => ({ args, fiber })));
		for (const { args, fiber } of running) {
			yield* announce(args);
			const { failure, output } = yield* Fiber.join(fiber);
			if (output !== "") {
				yield* Console.log(output);
			}
			failures.push(failure);
		}
		const test = ["run", "test", ...(coverage ? coverageArgs : [])];
		yield* announce(test);
		failures.push((yield* step(cwd, test, true)).failure);
		const failed = failures.filter((failure) => failure !== undefined);
		if (failed.length > 0) {
			yield* Console.error([`quality: ci failed ${failed.length} of ${plural(failures.length, "step")}:`, ...failed].join("\n"));
			return yield* new GateFailed();
		}
		yield* Console.log(`quality: ci passed ${plural(failures.length, "step")}.`);
	},
	Effect.scoped,
	(effect) => withHeavyLock(effect, { command: "quality ci" }).pipe(Effect.catchTag("HeavyLockError", setupFailure)),
);
