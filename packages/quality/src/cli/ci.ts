import { Console, Effect, Fiber } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { HeldLock } from "@shivaedev/heavy-lock/HeldLock.ts";
import { withHeavyLock } from "@shivaedev/heavy-lock/withHeavyLock.ts";
import { coverageArgs } from "#adapters/coverageArgs.ts";
import { generateFirst } from "#engine/generateFirst.ts";
import { GateFailed, setupFailure } from "#failure.ts";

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

// The tests take every core there is, so they run alone. Repairing another step means running everything again, so they wait until the rest passes.
export const ci = Effect.fn("Cli.ci")(
	function* (cwd: string, coverage = false) {
		yield* generateFirst(cwd);
		const failed: string[] = [];
		const findings: string[] = [];
		const running = yield* Effect.forEach(TOGETHER, (args) => Effect.map(Effect.forkScoped(step(cwd, args, false)), (fiber) => ({ args, fiber })));
		for (const { args, fiber } of running) {
			yield* announce(args);
			const { failure, output } = yield* Fiber.join(fiber);
			if (failure !== undefined) {
				failed.push(failure);
				findings.push(output);
			} else if (output !== "") {
				yield* Console.log(output);
			}
		}
		if (failed.length > 0) {
			yield* Console.log(findings.join("\n"));
			yield* Console.error([`quality: ci failed ${failed.length} of ${TOGETHER.length} steps, so the tests did not run:`, ...failed].join("\n"));
			return yield* new GateFailed();
		}
		const test = ["run", "test", ...(coverage ? coverageArgs : [])];
		yield* announce(test);
		const { failure } = yield* step(cwd, test, true);
		if (failure !== undefined) {
			yield* Console.error(`quality: ci passed everything but the tests:\n${failure}`);
			return yield* new GateFailed();
		}
		yield* Console.log(`quality: ci passed ${TOGETHER.length + 1} steps.`);
	},
	Effect.scoped,
	(effect) => withHeavyLock(effect, { command: "quality ci" }).pipe(Effect.catchTag("HeavyLockError", setupFailure)),
);
