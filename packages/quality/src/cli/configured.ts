import { Effect } from "effect";
import type { Command } from "#cli/args.ts";
import { writeBaseline } from "#cli/baseline.ts";
import { fix } from "#cli/fix.ts";
import { fixRule } from "#cli/fixRule.ts";
import type { Invocation } from "#cli/Invocation.ts";
import { lint } from "#cli/lint.ts";
import { pruneBaseline, tightenBaseline } from "#cli/shrink.ts";
import { Compiler } from "#compiler/service.ts";
import { installHook } from "#hooks/install.ts";
import { preCommitHook } from "#hooks/preCommit.ts";
import { setupHook } from "#hooks/setup.ts";

export type ConfiguredCommand = Extract<Command, { readonly config: string | undefined }>;

const runConfigured = Effect.fn("Cli.runConfigured")(function* (command: ConfiguredCommand, { cwd, launch }: Invocation) {
	switch (command._tag) {
		case "Setup":
			return yield* setupHook({ config: command.config, cwd, launch });
		case "Lint":
			return yield* lint(cwd, command.config, command.set, command.rules);
		case "Fix":
			return yield* command.rules.length === 0 ? fix(cwd, command.config) : fixRule(cwd, command.config, command.rules);
		case "BaselineWrite":
			return yield* writeBaseline(cwd, command.config, command.rules);
		case "BaselinePrune":
			return yield* pruneBaseline(cwd, command.config, command.against);
		case "BaselineTighten":
			return yield* tightenBaseline(cwd, command.config, command.staged);
		case "HooksInstall":
			return yield* installHook({ config: command.config, cwd, force: command.force, launch });
		case "HooksPreCommit":
			return yield* preCommitHook(cwd, command.config);
	}
});

export function configured(command: ConfiguredCommand, invocation: Invocation) {
	return Effect.provide(runConfigured(command, invocation), Compiler.layer);
}
