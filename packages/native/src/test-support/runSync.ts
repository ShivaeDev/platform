import { runCommandLine } from "#test/runCommandLine.ts";

export function runSync(root: string, args: readonly string[], searched?: string) {
	return runCommandLine(root, ["sync", ...args], searched === undefined ? {} : { "PATH": searched });
}
