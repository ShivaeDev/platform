import { realpathSync } from "node:fs";
import type { CommandResult } from "@shivaedev/command/runCommand.ts";

const PREFIX = "create-app: ";

function withoutWorkspace(text: string, workspace: string) {
	return text.replaceAll(realpathSync(workspace), "<workspace>").replaceAll(workspace, "<workspace>");
}

export function cliAnswer(result: CommandResult, workspace: string, success: (stdout: string) => string) {
	if (result.exitCode === 0) {
		return success(result.stdout);
	}
	const at = result.stderr.lastIndexOf(PREFIX);
	if (result.exitCode === 1 && at !== -1) {
		const message = result.stderr
			.slice(at)
			.split("\n")
			.filter((line) => !line.startsWith("[generated app timing]"))
			.join("\n")
			.trim();
		return withoutWorkspace(message, workspace);
	}
	return `crashed with exit ${result.exitCode}: ${result.stdout}${result.stderr}`;
}

export function scriptOutcome(result: CommandResult) {
	return result.exitCode === 0 ? "passed" : `failed with exit ${result.exitCode}:\n${result.stdout}${result.stderr}`;
}
