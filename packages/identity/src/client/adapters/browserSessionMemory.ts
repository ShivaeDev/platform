import { Effect } from "effect";

const STORAGE_KEY = "@shivaedev/identity/session";

function storage<A>(run: (store: Storage) => A) {
	return Effect.try(() => run(globalThis.localStorage));
}

export const browserSessionMemory = {
	changedElsewhere: (heard: () => void) => {
		function changed({ key }: StorageEvent) {
			if (key === STORAGE_KEY || key === null) {
				heard();
			}
		}
		globalThis.addEventListener("storage", changed);
		return () => globalThis.removeEventListener("storage", changed);
	},
	clear: storage((store) => store.removeItem(STORAGE_KEY)),
	read: storage((store) => store.getItem(STORAGE_KEY)),
	write: (value: string) => storage((store) => store.setItem(STORAGE_KEY, value)),
};
