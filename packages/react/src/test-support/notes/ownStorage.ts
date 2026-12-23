import { Clock, Effect, Layer } from "effect";
import { SessionMemory } from "@shivaedev/identity/client/SessionMemory.ts";
import { memoryQueryStorage } from "@shivaedev/test-kits/contract/memoryQueryStorage.ts";

function stored<A>(run: (storage: Storage) => A) {
	return Effect.try(() => run(globalThis.localStorage));
}

// The browsers of a story share one window, and with it the one place where a real browser remembers its session.
export const ownStorage = Effect.gen(function* () {
	const key = `session of ${crypto.randomUUID()}`;
	const notes = memoryQueryStorage();
	const memory: SessionMemory = {
		clear: stored((storage) => storage.removeItem(key)),
		read: stored((storage) => storage.getItem(key)),
		write: (value) => stored((storage) => storage.setItem(key, value)),
	};
	return {
		// As Safari does after a week without a visit, which leaves the cookie that signs her in.
		emptied: Effect.andThen(
			Effect.sync(() => notes.users.clear()),
			Effect.orDie(memory.clear),
		),
		layer: Layer.mergeAll(notes.layer, Layer.succeed(SessionMemory, memory), Layer.succeed(Clock.Clock, yield* Clock.Clock)),
		notes: notes.users,
		olderSession: Effect.orDie(
			memory.write(JSON.stringify({ session: { expiresAt: "1970-01-01T01:00:00.000Z", id: "alice session 1" }, user: { id: "alice" } })),
		),
		remembered: Effect.orElseSucceed(memory.read, () => null),
	};
});

export type OwnStorage = Effect.Success<typeof ownStorage>;
