import { Clock, Deferred, Effect, Equal, Exit } from "effect";
import type { Values } from "#ui/schema/Plan.ts";

const DOUBLE_TAP_MS = 500;

interface Running {
	readonly answer: Deferred.Deferred<unknown, unknown>;
	readonly asked: Values;
	endedAt?: number;
}

export type SaveOnce = ReturnType<typeof saveOnce>;

// A form that is opened again while its save still runs waits for that save, and a double tap sends one record, not two.
export function saveOnce() {
	const saves = new Map<string, Running>();
	return {
		isRunning: (draft: string, asked: Values) => {
			const last = saves.get(draft);
			return last !== undefined && last.endedAt === undefined && Equal.equals(last.asked, asked);
		},
		once: Effect.fnUntraced(function* <R>(draft: string, asked: Values, run: Effect.Effect<unknown, unknown, R>) {
			const now = yield* Clock.currentTimeMillis;
			const last = saves.get(draft);
			if (last !== undefined && Equal.equals(last.asked, asked) && now - (last.endedAt ?? now) < DOUBLE_TAP_MS) {
				return yield* Deferred.await(last.answer);
			}
			const save: Running = { answer: yield* Deferred.make<unknown, unknown>(), asked };
			saves.set(draft, save);
			const ends = Effect.fnUntraced(function* (exit: Exit.Exit<unknown, unknown>) {
				if (Exit.isSuccess(exit)) {
					save.endedAt = yield* Clock.currentTimeMillis;
				} else if (saves.get(draft) === save) {
					saves.delete(draft);
				}
				yield* Deferred.done(save.answer, exit);
			});
			return yield* Effect.onExit(run, ends);
		}),
	};
}
