import { DateTime, Schema } from "effect";
import { defineQueue } from "#server/definition.ts";

export const AccountSync = Schema.Struct({ account: Schema.String, turnedOnAt: Schema.DateTimeUtc });

type AccountSync = typeof AccountSync.Type;

export const TURNED_ON_AT = "2026-03-01T09:30:00.000Z";

const worker = { batchSize: 1, localConcurrency: 2, pollingIntervalSeconds: 0.5 } as const;

// Each keyed policy gets its own queue name, so a story's policy is visible in its stored jobs.
export function accountSyncQueue(policy: "short" | "stately" | "exclusive" | "key_strict_fifo") {
	return defineQueue({ key: ["account"], name: `account-sync-${policy}`, queue: { policy }, schema: AccountSync, worker });
}

export function turnedOnSyncQueue() {
	return defineQueue({ key: ["account", "turnedOnAt"], name: "turned-on-sync", queue: { policy: "stately" }, schema: AccountSync, worker });
}

export function sync(account: string, at: DateTime.Utc = DateTime.makeUnsafe(TURNED_ON_AT)): AccountSync {
	return { account, turnedOnAt: at };
}
