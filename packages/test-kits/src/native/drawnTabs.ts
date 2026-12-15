import type { NativeNavigationTab, NativeNavigationTabbarOptions } from "@capgo/capacitor-native-navigation";

// iOS 26 and later draws the bar itself, and the plugin draws the other two.
export type Drawing = "Android" | "iOS" | "iOS 26";

export interface ShownTab {
	readonly badge?: string;
	readonly icon: string;
	readonly title: string;
}

export interface ShownTabs {
	readonly badges: { readonly background: string | undefined; readonly text: string | undefined };
	readonly colors: {
		readonly background?: string | undefined;
		readonly glass?: "dark" | "light" | "the phone's theme";
		readonly inactive?: string | undefined;
		readonly tint?: string | undefined;
	};
	readonly selected: string | undefined;
	readonly tabs: readonly ShownTab[];
}

export interface DrawnTabs {
	readonly ids: readonly string[];
	readonly select: (index: number) => DrawnTabs;
	readonly selected: number;
	readonly shown: ShownTabs;
	readonly titles: readonly string[];
}

function shapes({ icon }: NativeNavigationTab): string {
	const drawable = /<(?<shape>circle|line|path|polygon|polyline|rect)\b/gu;
	return [...(icon?.svg ?? "").matchAll(drawable)].map(({ groups }) => groups?.shape).join(" ");
}

const MARKS: Readonly<Record<string, string>> = { " ": "an empty badge", "\u25CF": "a dot" };

function badge({ badge: given }: NativeNavigationTab, drawing: Drawing) {
	const text = String(given ?? "");
	if (text === "" || (text === "0" && drawing !== "iOS 26")) {
		return {};
	}
	return { badge: MARKS[text] ?? text };
}

function colorsOf({ colors, glass }: NativeNavigationTabbarOptions, drawing: Drawing): ShownTabs["colors"] {
	if (drawing === "iOS 26") {
		return { tint: colors?.tint };
	}
	const translucent = drawing === "iOS" || (glass?.surfaceAlpha ?? 0.62) < 1;
	return { background: translucent ? `${colors?.background}, translucent` : colors?.background, inactive: colors?.inactiveTint, tint: colors?.tint };
}

function badgesOf({ colors }: NativeNavigationTabbarOptions): ShownTabs["badges"] {
	const background = colors?.badgeBackground ?? "red";
	return { background: background === "#00000000" ? "none" : background, text: colors?.badgeText ?? "white" };
}

// Without a tab of the selected id Android selects the first, and iOS the one it had.
export function drawnTabs(options: NativeNavigationTabbarOptions, previous: number | undefined, drawing: Drawing): DrawnTabs {
	const tabs = options.tabs ?? [];
	const found = tabs.findIndex(({ id }) => id === options.selectedId);
	const fallback = drawing === "Android" ? 0 : (previous ?? 0);
	function drawn(selected: number): DrawnTabs {
		return {
			ids: tabs.map(({ id }) => id),
			select: drawn,
			selected,
			shown: {
				badges: badgesOf(options),
				colors: colorsOf(options, drawing),
				selected: tabs[selected]?.title,
				tabs: tabs.map((tab) => ({ ...badge(tab, drawing), icon: shapes(tab), title: tab.title ?? "" })),
			},
			titles: tabs.map(({ title }) => title ?? ""),
		};
	}
	return drawn(found === -1 ? fallback : found);
}
