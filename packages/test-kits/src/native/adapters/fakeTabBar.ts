import { WebPlugin } from "@capacitor/core";
import type { NativeNavigationInsetsResult, NativeNavigationTabbarOptions } from "@capgo/capacitor-native-navigation";
import { Effect, Layer } from "effect";
import { TabBarPlugin } from "@shivaedev/native/client/parts/TabBarPlugin.ts";
import { callOrder } from "#native/adapters/callOrder.ts";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";
import type { BrokenPlugin } from "#native/brokenCall.ts";
import { type DrawnTabs, drawnTabs } from "#native/drawnTabs.ts";
import { iphoneBar, iphoneBottom, liesDown, pageBottomMoved } from "#native/pageBottom.ts";

export interface FakeTabBarOptions {
	readonly broken?: BrokenPlugin | undefined;
	readonly iosVersion?: 18 | 26;
	readonly left?: string | undefined;
	readonly reportsTurn?: "after" | "before" | "with";
}

const BAR = 74;
const ANDROID_BOTTOM = 24;

const pageAnswers = Effect.callback<void>((resume) => {
	setTimeout(() => resume(Effect.void));
});

class TabBarEvents extends WebPlugin {
	resized(result: NativeNavigationInsetsResult) {
		this.notifyListeners("safeAreaChanged", result);
	}
	selected(id: string, index: number, title: string) {
		this.notifyListeners("tabSelect", { id, index, title });
	}
}

// The phone's tab bar as @capgo/capacitor-native-navigation draws it. Give it to installedPhone as one of its parts. `reportsTurn` says
// when the plugin tells the bar's height on the other side: before the page turns, with the turn, or after the page has answered to it.
// iOS 26 draws the bar's glass in the phone's own theme until the page gives the bar that exists its own. Android's plugin keeps a tap on
// the selected tab to itself, so it reaches the page only once the page has had the bar that exists watched.
export function fakeTabBar({ broken, iosVersion = 26, left, reportsTurn = "after" }: FakeTabBarOptions = {}) {
	const { answers, ...faults } = callOrder("NativeNavigation", broken);
	const events = new TabBarEvents();
	let system: PhoneSystem = "Android";
	let tabs: DrawnTabs | undefined = left === undefined ? undefined : drawnTabs({ tabs: [{ id: left, title: left }] }, undefined, "Android");
	let visible = left !== undefined;
	let covering = false;
	let seen: string[] = [];
	let glass: "dark" | "light" | "the phone's theme" = "the phone's theme";
	let watched: ((index: number) => void) | undefined;

	function drawnByIos() {
		return system === "iOS" && iosVersion === 26;
	}
	function report(lies = liesDown()): NativeNavigationInsetsResult {
		const bottom = covering && !drawnByIos() ? BAR + (system === "iOS" ? iphoneBottom(lies) : ANDROID_BOTTOM) : 0;
		const result = { insets: { bottom, left: 0, navbarHeight: 0, right: 0, systemTabbarHeight: bottom, tabbarHeight: bottom, top: 0 } };
		events.resized(result);
		return result;
	}
	function changed(covers: boolean, shows = "no bar"): NativeNavigationInsetsResult {
		covering = covers;
		seen.push((visible ? tabs?.shown.selected : undefined) ?? shows);
		const result = report();
		pageBottomMoved();
		return result;
	}
	function setTabbar(options: NativeNavigationTabbarOptions) {
		if (options.hidden === true) {
			const fades = visible && options.animated === true;
			visible = false;
			// An iPhone that only fades its bar out reports the height of one all the same.
			return changed(system === "iOS" && options.animated === true, fades ? "the bar fades out" : undefined);
		}
		tabs = drawnTabs(options, tabs?.selected, drawnByIos() ? "iOS 26" : system);
		visible = tabs.titles.length > 0;
		return changed(visible);
	}
	function shown() {
		if (!visible || tabs === undefined) {
			return undefined;
		}
		return drawnByIos() ? { ...tabs.shown, colors: { ...tabs.shown.colors, glass } } : tabs.shown;
	}
	return {
		...faults,
		addsToBottom: () => (drawnByIos() && visible ? iphoneBar() : 0),
		bar: shown,
		layer: (installedOn: PhoneSystem) =>
			Layer.sync(TabBarPlugin, () => {
				system = installedOn;
				return {
					addListener: (event: string, listener: Parameters<WebPlugin["addListener"]>[1]) => answers(() => events.addListener(event, listener)),
					setTabbar: (options) => answers(() => setTabbar(options)),
				};
			}),
		reopens: () => {
			tabs = undefined;
			visible = false;
			covering = false;
			seen = [];
			glass = "the phone's theme";
			watched = undefined;
		},
		seen: (): readonly string[] => [...seen],
		tabBarTheme: (dark: boolean) => {
			if (tabs !== undefined) {
				glass = dark ? "dark" : "light";
			}
		},
		taps: (title: string) =>
			Effect.suspend(() => {
				const index = visible ? (tabs?.titles.indexOf(title) ?? -1) : -1;
				const id = tabs?.ids[index];
				if (tabs === undefined || id === undefined) {
					return Effect.die(new Error(`The phone shows no tab ${title}`));
				}
				const again = index === tabs.selected;
				tabs = tabs.select(index);
				return Effect.sync(() => (again && system === "Android" ? watched?.(index) : events.selected(id, index, title)));
			}),
		turns: (turn: Effect.Effect<void>) => {
			if (reportsTurn === "before") {
				return Effect.andThen(
					Effect.sync(() => report(!liesDown())),
					turn,
				);
			}
			return turn.pipe(Effect.andThen(reportsTurn === "with" ? Effect.void : pageAnswers), Effect.andThen(Effect.sync(() => void report())));
		},
		watchTabs: (tapped: (index: number) => void) => {
			if (tabs !== undefined) {
				watched = tapped;
			}
		},
	};
}
