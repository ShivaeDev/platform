import { WebPlugin } from "@capacitor/core";
import type { NativeNavigationInsetsResult, NativeNavigationTabbarOptions } from "@capgo/capacitor-native-navigation";
import { Effect, Layer } from "effect";
import { TabBarPlugin } from "@shivaedev/native/client/parts/TabBarPlugin.ts";
import { callOrder } from "#native/adapters/callOrder.ts";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";
import type { BrokenPlugin } from "#native/brokenUpdates.ts";
import { type DrawnTabs, drawnTabs } from "#native/drawnTabs.ts";

export interface FakeTabBarOptions {
	readonly broken?: BrokenPlugin | undefined;
	readonly iosVersion?: 18 | 26;
	readonly left?: string | undefined;
}

const BAR = 74;
const SAFE_AREA = { android: 24, ios: 34 };

class TabBarEvents extends WebPlugin {
	resized(result: NativeNavigationInsetsResult) {
		this.notifyListeners("safeAreaChanged", result);
	}
	selected(id: string, index: number, title: string) {
		this.notifyListeners("tabSelect", { id, index, title });
	}
}

// The phone's tab bar as @capgo/capacitor-native-navigation draws it. Give it to fakePhone as one of its parts.
export function fakeTabBar({ broken, iosVersion = 26, left }: FakeTabBarOptions = {}) {
	const { answers, ...faults } = callOrder("NativeNavigation", broken);
	const events = new TabBarEvents();
	let system: PhoneSystem = "Android";
	let tabs: DrawnTabs | undefined = left === undefined ? undefined : drawnTabs({ tabs: [{ id: left, title: left }] }, undefined, "Android");
	let visible = left !== undefined;
	let seen: string[] = [];

	function changed(covers: boolean, shows = "no bar"): NativeNavigationInsetsResult {
		const above = system === "iOS" && iosVersion === 26;
		const bottom = covers && !above ? BAR + (system === "iOS" ? SAFE_AREA.ios : SAFE_AREA.android) : 0;
		const result = { insets: { bottom, left: 0, navbarHeight: 0, right: 0, systemTabbarHeight: bottom, tabbarHeight: bottom, top: 0 } };
		seen.push((visible ? tabs?.shown.selected : undefined) ?? shows);
		events.resized(result);
		return result;
	}
	function setTabbar(options: NativeNavigationTabbarOptions) {
		if (options.hidden === true) {
			const fades = visible && options.animated === true;
			visible = false;
			// An iPhone that only fades its bar out reports the height of one all the same.
			return changed(system === "iOS" && options.animated === true, fades ? "the bar fades out" : undefined);
		}
		tabs = drawnTabs(options, tabs?.selected, system === "iOS" && iosVersion === 26 ? "iOS 26" : system);
		visible = tabs.titles.length > 0;
		return changed(visible);
	}
	return {
		...faults,
		bar: () => (visible ? tabs?.shown : undefined),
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
			seen = [];
		},
		seen: (): readonly string[] => [...seen],
		taps: (title: string) =>
			Effect.suspend(() => {
				const index = visible ? (tabs?.titles.indexOf(title) ?? -1) : -1;
				const id = tabs?.ids[index];
				if (tabs === undefined || id === undefined) {
					return Effect.die(new Error(`The phone shows no tab ${title}`));
				}
				const again = index === tabs.selected;
				tabs = tabs.select(index);
				return again && system === "Android" ? Effect.void : Effect.sync(() => events.selected(id, index, title));
			}),
	};
}
