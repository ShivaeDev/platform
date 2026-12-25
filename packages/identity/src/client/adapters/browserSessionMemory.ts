import { Effect } from "effect";
import { SESSION_KEY } from "#client/sessionKey.ts";

function storage<A>(run: (store: Storage) => A) {
	return Effect.try(() => run(globalThis.localStorage));
}

export const browserSessionMemory = {
	clear: storage((store) => store.removeItem(SESSION_KEY)),
	read: storage((store) => store.getItem(SESSION_KEY)),
	write: (value: string) => storage((store) => store.setItem(SESSION_KEY, value)),
};
