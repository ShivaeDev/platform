import { Effect } from "effect";
import { isSensitiveKey, redactText } from "@shivaedev/errors/sensitive.ts";
import type { PgBossClient } from "#server/adapters/client.ts";

type Listener = (error: Error) => void;

const key = Symbol.for("@shivaedev/jobs/server/error-observers");
const shared: unknown = Reflect.get(globalThis, key);
const observers: WeakMap<WeakKey, unknown> = shared instanceof WeakMap ? shared : new WeakMap<WeakKey, unknown>();
Reflect.set(globalThis, key, observers);

export function logClientError(error: Error): Effect.Effect<void> {
	const message = { event: "pg_boss_error", message: redactText(error.message, isSensitiveKey) };
	return Reflect.get(error, "code") === "57P01" ? Effect.logDebug(message) : Effect.logError(message);
}

export function observeClientErrors(client: PgBossClient, listener: Listener): void {
	const previous = observers.get(client);
	if (typeof previous === "function") {
		previous();
	}
	// Pool shutdown can resolve before its clients finish disconnecting, so the listener outlives the client's stop.
	client.on("error", listener);
	observers.set(client, () => client.off("error", listener));
}
