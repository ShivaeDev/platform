import { Effect, Queue, Stream } from "effect";
import { phoneTabs } from "#client/parts/adapters/phoneTabs.ts";
import { barHeight } from "#client/parts/barHeight.ts";
import { type BarColors, barState } from "#client/parts/barState.ts";
import { signal } from "#client/parts/signal.ts";
import { watchKeyboard } from "#client/parts/watchKeyboard.ts";
import { watchPage } from "#client/parts/watchPage.ts";
import { drawBars, openBar } from "#client/phoneBar.ts";

// How long the app may take to follow a tap before the selection goes back to where the app stayed.
const FOLLOW_LIMIT = "500 millis";

// Draws the bar of the open screen on the phone until the phone's bar fails. The bar outlives the page, so a start takes away what the page
// before it left.
export const drawTabs = Effect.fn("Native.drawTabs")(function* (colors: BarColors) {
	const changes = yield* signal;
	const taps = yield* signal;
	const phone = yield* phoneTabs;
	const height = yield* barHeight;
	const state = barState(colors);

	yield* Effect.addFinalizer(() => phone.leave);
	yield* phone.hide(true);
	yield* phone.onHeight((bottom) => {
		if (state.visible()) {
			height.is(bottom);
		}
	});
	yield* phone.onTap((id) => {
		const bar = state.tapped(id);
		if (bar !== undefined) {
			taps.give();
			changes.give();
			bar.onSelect(id);
		}
	});
	const keyboardOpen = yield* watchKeyboard(changes.give);
	yield* watchPage(changes.give);
	yield* drawBars(changes.give);

	const draw = Effect.suspend(() => {
		const covered = keyboardOpen();
		const next = state.next(covered);
		height.keep(openBar() !== undefined && !covered);
		if (next === undefined) {
			return Effect.void;
		}
		return Effect.ensuring(next === "hidden" ? phone.hide(!covered) : phone.draw(next), Effect.sync(state.sent));
	});
	const followTaps = Stream.fromQueue(taps.given).pipe(
		Stream.debounce(FOLLOW_LIMIT),
		Stream.runForEach(() =>
			Effect.sync(() => {
				state.forgetTap();
				changes.give();
			}),
		),
	);
	yield* Effect.all([Effect.forever(Effect.andThen(Queue.take(changes.given), draw)), followTaps], { concurrency: "unbounded", discard: true });
}, Effect.scoped);
