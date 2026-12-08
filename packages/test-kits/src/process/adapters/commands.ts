import process from "node:process";
import type { CommandLine } from "effect/process";
import { ChildProcess } from "effect/process";

export interface CommandChange {
	readonly args?: readonly CommandLine.Word[] | undefined;
	readonly command?: string | undefined;
	readonly env?: Readonly<Record<string, string>> | undefined;
}

export interface EnvironmentChange {
	readonly env: Readonly<Record<string, string>>;
}

// A Node child runs on the same Node binary as the story, so a kit does not depend on the PATH it may be rewriting.
export function nodeCommand(args: readonly string[], options?: ChildProcess.CommandOptions): ChildProcess.StandardCommand {
	return ChildProcess.make(process.execPath, args, options);
}

export function rewriteCommand(command: ChildProcess.StandardCommand, change: CommandChange): ChildProcess.StandardCommand;
export function rewriteCommand(command: ChildProcess.Command, change: EnvironmentChange): ChildProcess.Command;
export function rewriteCommand(command: ChildProcess.Command, change: CommandChange): ChildProcess.Command {
	const changed = change.env === undefined ? command : ChildProcess.setEnv(command, change.env);
	if (changed._tag !== "StandardCommand" || (change.command === undefined && change.args === undefined)) {
		return changed;
	}
	return ChildProcess.make(change.command ?? changed.command, change.args ?? changed.args, changed.options);
}
