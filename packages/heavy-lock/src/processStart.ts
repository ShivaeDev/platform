import { Effect, Option } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import type { Holder } from "#holder.ts";

// `ps` prints the start time in the locale's format, so every implementation reads it in the C locale to compare it byte for byte.
export function processStartTime(pid: number) {
	return Effect.map(runCommand("ps", ["-o", "lstart=", "-p", String(pid)], { env: { "LC_ALL": "C" }, extendEnv: true }), (ps) => {
		const started = ps.stdout.trim();
		return ps.exitCode === 0 && started !== "" ? Option.some(started) : Option.none<string>();
	});
}
// A holder killed outright leaves its lock behind, and the OS may hand its pid to a new process.
export function isHolderAlive(holder: Holder) {
	return Effect.map(processStartTime(holder.pid), (started) => Option.contains(started, holder.processStartedAt));
}
