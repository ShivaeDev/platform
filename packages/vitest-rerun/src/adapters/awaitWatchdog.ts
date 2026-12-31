import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { type EventEmitter, once } from "node:events";
import { Effect, Predicate } from "effect";

const STARTED_PROCESSES = "child_process";

interface ChildProcess extends EventEmitter {
	readonly connected: boolean;
	readonly exitCode: number | null;
	readonly ref: () => void;
	readonly signalCode: string | null;
	readonly spawnargs: readonly string[];
}

interface Started {
	readonly process: ChildProcess;
}

function isStarted(message: unknown): message is Started {
	return Predicate.hasProperty(message, "process");
}

function isEnding({ connected, exitCode, signalCode, spawnargs }: ChildProcess) {
	return spawnargs.some((argument) => argument.endsWith("watchdog.js")) && !connected && exitCode === null && signalCode === null;
}

// Vitest's watchdog ends just after Vitest does. An orphan stays in the process group until the machine's first process collects it,
// and whoever started this one waits for the group: a second on every run in a container.
export const awaitWatchdog = Effect.acquireRelease(
	Effect.sync(() => {
		const children: ChildProcess[] = [];
		function remember(message: unknown) {
			if (isStarted(message)) {
				children.push(message.process);
			}
		}
		subscribe(STARTED_PROCESSES, remember);
		return { children, remember };
	}),
	({ children, remember }) =>
		Effect.promise(async () => {
			unsubscribe(STARTED_PROCESSES, remember);
			for (const watchdog of children.filter(isEnding)) {
				watchdog.ref();
				await once(watchdog, "exit");
			}
		}),
);
