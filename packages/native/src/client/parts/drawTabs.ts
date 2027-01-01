import { Effect, Queue, Stream } from "effect";
import { watchPageBottom } from "#client/parts/adapters/pageBottom.ts";
import { phoneTabs } from "#client/parts/adapters/phoneTabs.ts";
import { onSelectedTabTap } from "#client/parts/adapters/selectedTab.ts";
import { barHeight } from "#client/parts/barHeight.ts";
import { type BarColors, barState } from "#client/parts/barState.ts";
import { openBars } from "#client/parts/openBars.ts";
import { signal } from "#client/parts/signal.ts";
import { watchKeyboard } from "#client/parts/watchKeyboard.ts";
import { watchPage } from "#client/parts/watchPage.ts";
import { drawBars } from "#client/phoneBar.ts";

// How long the app may take to follow a tap before the selection goes back to where the app stayed.
const FOLLOW_LIMIT = "500 millis";

// Draws the bar of the open screen on the phone until the phone's bar fails. The bar outlives the page, so a start takes away what the page
// before it left. The height the plugin tells includes the phone's own area, which the page learns on another way and at another time, so it
// is told again when that area is known.
export const drawTabs = Effect.fn("Native.drawTabs")(function* (colors: BarColors) {
	const changes = yield* signal;
	const taps = yield* signal;
	const phone = yield* phoneTabs;
	const height = yield* barHeight;
	const openBar = yield* openBars;
	const state = barState(colors, openBar);

	yield* Effect.addFinalizer(() => phone.leave);
	yield* phone.hide;
	let told = 0;
	function tell(bottom: number) {
		if (state.visible()) {
			told = bottom;
			height.drawnByPlugin(told);
		}
	}
	yield* phone.onHeight(tell);
	yield* watchPageBottom(({ covered, own }) => {
		height.over(own);
		height.drawnBySystem(covered);
		tell(told);
	});
	function tapped(id: string) {
		const bar = state.tapped(id);
		if (bar !== undefined) {
			taps.give();
			changes.give();
			bar.onSelect(id);
		}
	}
	yield* phone.onTap(tapped);
	yield* onSelectedTabTap((index) => {
		const tab = openBar()?.tabs()[index];
		if (tab !== undefined) {
			tapped(tab.id);
		}
	});
	const keyboardOpen = yield* watchKeyboard(changes.give);
	yield* watchPage(changes.give);
	yield* drawBars(changes.give);
	changes.give();

	const draw = Effect.suspend(() => {
		const covered = keyboardOpen();
		const next = state.next(covered);
		height.keep(openBar() !== undefined && !covered);
		if (next === undefined) {
			return Effect.void;
		}
		return Effect.ensuring(next === "hidden" ? phone.hide : phone.draw(next), Effect.sync(state.sent));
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
