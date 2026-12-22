import process from "node:process";
import { fileURLToPath } from "node:url";
import { CLI_ARGUMENTS } from "#test/cliProcess.ts";

export function cliEnvironment(lock: string, extra: Record<string, string> = {}): Record<string, string> {
	return {
		"HEAVY_PROCESS_LOCK": lock,
		"PATH": "/usr/bin:/bin",
		...extra,
	};
}

export type CommandLine = readonly [string, ...string[]];

function shell(script: string): CommandLine {
	return ["/bin/sh", "-c", `echo running; ${script}`];
}

const WRAPPED_BUILD = [process.execPath, ...CLI_ARGUMENTS, "--", "/bin/sh", "-c", "exit 0"];

export const commands = {
	callsWrappedBuild: [
		...shell('"$@" && printf "holder id=%s\\nlock=%s\\n" "$HEAVY_PROCESS_LOCK_ID" "$(cat "$HEAVY_PROCESS_LOCK")"'),
		"ready",
		...WRAPPED_BUILD,
	] satisfies CommandLine,
	exitsWith: (code: number) => shell(`exit ${code}`),
	holdsUntilReleased: shell("read line"),
	killsItself: shell("kill -KILL $$"),
	reportsArguments: (...args: readonly string[]): CommandLine => [...shell('printf "%s\\n" "$@"; echo compiling >&2; exit 3'), "check", ...args],
	// The shell leader ignores the signals and stays alive, so only the group signal, not exit-time cleanup, reaches its descendant.
	// An asynchronous command reads /dev/null, so descriptor 4 hands it the leader's standard input.
	withDescendantExitingOnInterrupt: (code: number): CommandLine => [
		"/bin/sh",
		"-c",
		`trap '' HUP TERM INT; exec 4<&0; "$0" "$1" "$2" <&4 4<&- & wait $!`,
		process.execPath,
		fileURLToPath(import.meta.resolve("#test/signalDescendant.ts")),
		String(code),
	],
};
