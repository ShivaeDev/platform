import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

function unobserved(pid: number, cause: unknown) {
	return Effect.die(new Error(`Could not observe process ${pid} with C-locale ps.`, { cause }));
}

export const startTime = Effect.fn("LockStory.startTime")(function* (pid: number) {
	const result = yield* runCommand("ps", ["-o", "lstart=", "-p", String(pid)], { env: { "LC_ALL": "C", "PATH": "/usr/bin:/bin" } }).pipe(
		Effect.catch((cause) => unobserved(pid, cause)),
	);
	if (result.exitCode !== 0 || result.stdout.trim() === "") {
		return yield* unobserved(pid, result.stderr);
	}
	return result.stdout.trim();
});
