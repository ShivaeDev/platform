import { Effect } from "effect";

let loadsNow = 0;
const listeners = new Set<() => void>();

export function isLoadingPages(): boolean {
	return loadsNow > 0;
}

// Code that is loaded ahead draws nothing, so a test that waits for it has to be told.
export function onPagesLoaded(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

interface Code<TFile> {
	readonly load: () => Promise<TFile>;
}

// Code that is loaded when somebody needs it. The bundler makes a file of its own from the `import` in `load`.
export function loadCode<TFile>({ load }: Code<TFile>) {
	return Effect.acquireUseRelease(
		Effect.sync(() => {
			loadsNow += 1;
		}),
		() => Effect.tryPromise(load),
		() =>
			Effect.sync(() => {
				loadsNow -= 1;
				for (const listener of listeners) {
					listener();
				}
			}),
	);
}
