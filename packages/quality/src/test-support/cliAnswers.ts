import { constants } from "node:os";
import { Effect } from "effect";
import type { CommandResult } from "@shivaedev/command/runCommand.ts";
import { qualityWith, runQualityWith } from "#testing/adapters/cli.ts";

export type CliOutcome = "passed" | "rejected" | "invalid" | `exited ${string}`;

const OUTCOMES: ReadonlyMap<number, CliOutcome> = new Map([
	[0, "passed"],
	[1, "rejected"],
	[2, "invalid"],
]);

export interface CliAnswer {
	readonly outcome: CliOutcome;
	readonly stderr: string;
	readonly stdout: string;
}

export interface CliEngine {
	answer: CliAnswer | undefined;
	readonly environment?: Readonly<Record<string, string>>;
	readonly root: string;
}

// A shell reports a child killed by a signal as 128 plus the signal number.
export function closedWith(code: number | null, signal: NodeJS.Signals | null): number {
	return code ?? 128 + (signal === null ? 0 : constants.signals[signal]);
}

export function answerOf(run: CommandResult): CliAnswer {
	return { outcome: OUTCOMES.get(run.exitCode) ?? `exited ${String(run.exitCode)}`, stderr: run.stderr, stdout: run.stdout };
}

function answered(engine: CliEngine): CliAnswer {
	if (engine.answer === undefined) {
		throw new Error("Run quality before reading its answer");
	}
	return engine.answer;
}

function recorded(engine: CliEngine, run: CommandResult): CliAnswer {
	engine.answer = answerOf(run);
	return engine.answer;
}

export function cliVerbs(engine: CliEngine, tell: (line: string) => void) {
	return {
		outcome: () => Effect.sync(() => answered(engine).outcome),
		runs: (...args: readonly string[]) =>
			Effect.gen(function* () {
				tell(`the author runs quality ${args.join(" ")}`);
				return recorded(engine, yield* runQualityWith(engine.root, engine.environment ?? {}, ...args));
			}),
		spawns: (...args: readonly string[]) =>
			Effect.gen(function* () {
				tell(`the author starts the quality executable with ${args.length === 0 ? "no arguments" : args.join(" ")}`);
				return recorded(engine, yield* qualityWith(engine.root, engine.environment ?? {}, ...args));
			}),
		stderr: () => Effect.sync(() => answered(engine).stderr),
		stdout: () => Effect.sync(() => answered(engine).stdout),
	};
}
