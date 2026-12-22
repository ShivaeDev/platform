import { join } from "node:path";
import type { FlakyTest } from "#flakyTests.ts";
import type { Files } from "#tasks.ts";

export interface FailedAttempts {
	readonly durations: readonly number[];
	readonly messages: readonly string[];
}

export interface Snapshot {
	readonly coverage: readonly string[];
	readonly failures: ReadonlyMap<string, FailedAttempts>;
	readonly files: Files;
	readonly flaky: readonly FlakyTest[];
}

export const NOTHING_RAN: Snapshot = { coverage: [], failures: new Map(), files: [], flaky: [] };

// Only an attempt that a rerun can fix leaves a snapshot, so its presence asks for the next attempt.
export function snapshotPath(scratch: string, attempt: number) {
	return join(scratch, `attempt-${attempt}`);
}
