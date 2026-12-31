import { Effect } from "effect";

let loadsNow = 0;

// For a test that waits until the app is done.
export function isLoadingPages(): boolean {
	return loadsNow > 0;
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
			}),
	);
}
