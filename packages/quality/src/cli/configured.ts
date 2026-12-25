import { Effect } from "effect";
import type { Command } from "#cli/args.ts";
import { pruneBaseline, writeBaseline } from "#cli/baseline.ts";
import { fix } from "#cli/fix.ts";
import { lint } from "#cli/lint.ts";
import { Compiler } from "#compiler/service.ts";
import { preCommitHook } from "#hooks/preCommit.ts";

export type ConfiguredCommand = Extract<Command, { readonly config: string | undefined }>;

const runConfigured = Effect.fn("Cli.runConfigured")(function* (command: ConfiguredCommand, cwd: string) {
	switch (command._tag) {
		case "Lint":
			return yield* lint(cwd, command.config, command.set, command.rules);
		case "Fix":
			return yield* fix(cwd, command.config, command.paths);
		case "BaselineWrite":
			return yield* writeBaseline(cwd, command.config, command.rules);
		case "BaselinePrune":
			return yield* pruneBaseline(cwd, command.config);
		case "HooksPreCommit":
			return yield* preCommitHook(cwd, command.config);
	}
});

export function configured(command: ConfiguredCommand, cwd: string) {
	return Effect.provide(runConfigured(command, cwd), Compiler.layer);
}
