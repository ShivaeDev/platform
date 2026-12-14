import { Effect } from "effect";
import { liesDown } from "#client/parts/liesDown.ts";

const BAR = "--native-tab-bar";
const PHONE = "--safe-area-inset-bottom";

// What safe-area.css reads. The page is only written to when a value changes, because a change of the page is looked at for dialogs. The bar
// is remembered without the phone's own area, once for a phone that stands and once for one that lies on its side.
export const barHeight = Effect.gen(function* () {
	const bars = new Map<boolean, number>();
	const written = new Map<string, string>();
	let kept = false;
	let last = 0;
	let own = 0;
	function write(name: string, value: string) {
		if (value === (written.get(name) ?? "")) {
			return;
		}
		written.set(name, value);
		document.documentElement.style.setProperty(name, value);
	}
	function show() {
		const height = bars.get(liesDown()) ?? last;
		write(BAR, kept && height > 0 ? `${own + height}px` : "");
	}
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			write(BAR, "");
			write(PHONE, "");
		}),
	);
	// The plugin says 0 for a bar that iOS draws itself, and the browser no more than the phone's own area while that bar is on its way. Only
	// the system's bar has another height on each side. What the browser says also limits the phone's area, because it changes with the turn.
	function bar(height: number) {
		if (height > own) {
			last = height - own;
			return true;
		}
		return false;
	}
	return {
		drawnByPlugin: (height: number) => {
			if (bar(height)) {
				show();
			}
		},
		drawnBySystem: (height: number) => {
			if (bar(height)) {
				bars.set(liesDown(), last);
				show();
			}
		},
		keep: (keeps: boolean) => {
			kept = keeps;
			show();
		},
		over: (phone: number) => {
			own = phone;
			write(PHONE, `min(env(safe-area-inset-bottom), ${phone}px)`);
			show();
		},
	};
});
