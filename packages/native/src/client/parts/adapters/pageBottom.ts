import { Effect, Queue } from "effect";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { liesDown } from "#client/parts/liesDown.ts";
import { signal } from "#client/parts/signal.ts";

// `covered` is what the browser keeps free: from iOS 26 on that includes the phone's bar, because the page lies inside the system's own
// controller. `own` is the phone's safe area, which the app's window knows without the bar.
export interface PageBottom {
	readonly covered: number;
	readonly own: number;
}

const askPhone = Effect.gen(function* () {
	const { page } = yield* PhonePlugins;
	return yield* Effect.tryPromise(() => page.safeArea());
}).pipe(Effect.timeout("5 seconds"));

function observed(changed: (covered: number) => void) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			const probe = document.createElement("div");
			probe.setAttribute("aria-hidden", "true");
			probe.style.cssText = "position:fixed;visibility:hidden;width:0;height:calc(env(safe-area-inset-bottom))";
			const observer = new ResizeObserver((entries) => {
				for (const { contentRect } of entries) {
					changed(contentRect.height);
				}
			});
			document.body.append(probe);
			observer.observe(probe);
			return { observer, probe };
		}),
		({ observer, probe }) =>
			Effect.sync(() => {
				observer.disconnect();
				probe.remove();
			}),
	);
}

// Only an iPhone says it, and not one whose project was generated before it could: there the page keeps what the browser says. An observer
// hears of a change in the frame that shows it, so the page does not appear with the old value.
export const watchPageBottom = Effect.fnUntraced(function* (changed: (bottom: PageBottom) => void) {
	const { platform } = yield* PhonePlugins;
	if (platform.getPlatform() !== "ios") {
		return;
	}
	const moved = yield* signal;
	let covered = 0;
	let known: { readonly own: number; readonly turned: boolean } | undefined;
	const ask = Effect.gen(function* () {
		const { bottom: own } = yield* askPhone;
		known = { own, turned: liesDown() };
		changed({ covered, own });
	}).pipe(Effect.ignore);
	yield* ask;
	yield* observed((height) => {
		covered = height;
		if (known?.turned === liesDown()) {
			changed({ covered, own: known.own });
		}
		moved.give();
	});
	yield* Effect.forkScoped(Effect.forever(Effect.andThen(Queue.take(moved.given), ask)));
});
