import type { NativeNavigationTabbarOptions } from "@capgo/capacitor-native-navigation";
import type { PhoneTab } from "#client/phoneTab.ts";
import type { TabBarColors } from "#NativeApp.ts";

export interface DrawnBar {
	readonly colors: TabBarColors;
	readonly dark: boolean;
	readonly selected: string;
	readonly tabs: readonly PhoneTab[];
}

const RED = "#ff3b30";
const WHITE = "#ffffff";
const CLEAR = "#00000000";

// The phones know only badges with text on a disc, which covers part of the icon, and one pair of colors for the whole bar. So a mark is a
// small round character on a clear disc, unless another tab shows a number and needs the disc: then the mark is an empty one.
function badges({ badge = RED, badgeText = WHITE }: TabBarColors, tabs: readonly PhoneTab[]) {
	return tabs.some((tab) => tab.badge !== undefined)
		? { colors: { badgeBackground: badge, badgeText }, mark: " " }
		: { colors: { badgeBackground: CLEAR, badgeText: badge }, mark: "\u25CF" };
}

export function barOptions({ colors, selected, tabs }: DrawnBar): NativeNavigationTabbarOptions {
	const { background, inactive, tint } = colors;
	const drawn = badges(colors, tabs);
	return {
		animated: true,
		colors: { background, inactiveTint: inactive, tint, ...drawn.colors },
		// Android would let the page shine through the bar without blurring it, and the titles would be hard to read.
		glass: { surfaceAlpha: 1 },
		selectedId: selected,
		style: { placement: "bottom" },
		tabs: tabs.map(({ icon, marked, ...tab }) => ({
			...tab,
			...(icon === undefined ? {} : { icon: { svg: icon } }),
			...(marked === true ? { badge: drawn.mark } : {}),
		})),
	};
}
