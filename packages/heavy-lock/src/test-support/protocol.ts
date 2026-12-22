import { readFileSync } from "node:fs";
import process from "node:process";
import { Effect, Option } from "effect";
import { decodeHolder, type Holder } from "#holder.ts";
import { tryAcquire } from "#lockFile.ts";
import { type Lock, type LockPath, readLock, writeLock } from "#test/lock.ts";
import { startTime } from "#test/startTime.ts";

const reference = readFileSync(new URL("./fixtures/reference-holder.lock", import.meta.url), "utf8");
const referenceHolder: Holder = {
	command: 'pnpm --filter "@shivaedev/*" test',
	cwd: "/repo/checkout",
	id: "3f1c9a52-0d4e-4b8f-9a71-5c2e8d6b4f10",
	pid: 4242,
	processStartedAt: "Sat Sep 26 12:00:00 2026",
	startedAtMs: 1_790_409_600_123,
};

export const writeReference = Effect.fn("LockStory.writeReference")(function* (engine: Lock) {
	const processStartedAt = yield* startTime(process.pid);
	writeLock(
		engine.lock,
		reference.replace(`"pid":${referenceHolder.pid}`, `"pid":${process.pid}`).replace(referenceHolder.processStartedAt, processStartedAt),
	);
});

export function protocolVerbs(engine: Lock, tell: (line: string) => void) {
	return {
		publishesReference: () =>
			Effect.gen(function* () {
				tell("the reference holder is published");
				const blocker = yield* tryAcquire(engine.lock, referenceHolder);
				if (Option.isSome(blocker)) {
					return yield* Effect.die(new Error("The reference holder found the lock already held."));
				}
			}),
		recordedHolder: (path: LockPath) =>
			Effect.sync(() => {
				const content = readLock(engine.paths[path]);
				return content === undefined ? "nothing" : Option.getOrElse(decodeHolder(content), () => "an unreadable holder");
			}),
		reference,
	};
}
