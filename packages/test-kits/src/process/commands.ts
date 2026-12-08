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

export function rewriteCommand(command: ChildProcess.StandardCommand, change: CommandChange): ChildProcess.StandardCommand;
export function rewriteCommand(command: ChildProcess.Command, change: EnvironmentChange): ChildProcess.Command;
export function rewriteCommand(command: ChildProcess.Command, change: CommandChange): ChildProcess.Command {
	const changed = change.env === undefined ? command : ChildProcess.setEnv(command, change.env);
	if (changed._tag !== "StandardCommand" || (change.command === undefined && change.args === undefined)) {
		return changed;
	}
	return ChildProcess.make(change.command ?? changed.command, change.args ?? changed.args, changed.options);
}
