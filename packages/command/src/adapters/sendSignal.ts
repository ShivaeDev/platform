import process from "node:process";
import { Effect, PlatformError } from "effect";
import type { ChildProcess } from "effect/process";

function signalled(pid: number, signal: ChildProcess.Signal) {
	if (process.platform !== "win32") {
		try {
			process.kill(-pid, signal);
			return;
		} catch {
			// A child whose group is already gone is signalled alone, as effect/process does.
		}
	}
	process.kill(pid, signal);
}

// effect/process only signals a child to stop it and then waits for its exit, so a signal the child survives goes through Node.
// Like effect/process, it reaches the child's process group, which the child leads on POSIX, so the child's own children receive it too.
export function sendSignal(pid: number, signal: ChildProcess.Signal) {
	return Effect.try({
		catch: (cause) =>
			PlatformError.systemError({ _tag: "Unknown", cause, method: "signal", module: "Command", pathOrDescriptor: pid, syscall: "kill" }),
		try: () => signalled(pid, signal),
	});
}
