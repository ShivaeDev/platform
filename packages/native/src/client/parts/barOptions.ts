import type { NativeNavigationTabbarOptions } from "@capgo/capacitor-native-navigation";
import type { PhoneTab } from "#client/phoneTab.ts";
import type { TabBarColors } from "#NativeApp.ts";

export interface DrawnBar {
	readonly colors: TabBarColors;
	readonly selected: string;
	readonly tabs: readonly PhoneTab[];
}

function withIcon({ icon, ...tab }: PhoneTab) {
	return icon === undefined ? tab : { ...tab, icon: { svg: icon } };
}

export function barOptions({ colors: { background, inactive, tint }, selected, tabs }: DrawnBar): NativeNavigationTabbarOptions {
	return {
		animated: true,
		colors: { background, inactiveTint: inactive, tint },
		// Android would let the page shine through the bar without blurring it, and the titles would be hard to read.
		glass: { surfaceAlpha: 1 },
		selectedId: selected,
		style: { placement: "bottom" },
		tabs: tabs.map(withIcon),
	};
}
