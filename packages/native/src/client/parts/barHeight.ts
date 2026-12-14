import { Effect } from "effect";

const PROPERTY = "--native-tab-bar";

// What safe-area.css reads. The page is only written to when the height changes, because a change of the page is looked at for dialogs.
export const barHeight = Effect.gen(function* () {
	let height = 0;
	let kept = false;
	let written = 0;
	function write(next: number) {
		if (next === written) {
			return;
		}
		written = next;
		if (next === 0) {
			document.documentElement.style.removeProperty(PROPERTY);
		} else {
			document.documentElement.style.setProperty(PROPERTY, `${next}px`);
		}
	}
	yield* Effect.addFinalizer(() => Effect.sync(() => write(0)));
	return {
		is: (next: number) => {
			height = next;
			write(kept ? height : 0);
		},
		keep: (keeps: boolean) => {
			kept = keeps;
			write(kept ? height : 0);
		},
	};
});
