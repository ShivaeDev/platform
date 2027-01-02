import { Equal } from "effect";
import { openDialog } from "@shivaedev/contract/openDialog.ts";
import type { PhoneBar } from "#client/PhoneBar.ts";
import { pageTheme } from "#client/pageTheme.ts";
import type { DrawnBar } from "#client/parts/barOptions.ts";
import type { NativeApp } from "#NativeApp.ts";

export type BarColors = NonNullable<NonNullable<NativeApp["parts"]>["tabBar"]>;

// What the phone shows is known from what was sent and what was tapped, so only a difference is sent: Android builds every tab anew on each
// call, under the person's finger. It is unknown when a bar was on its way to the phone during a tap, because that bar undoes the tap.
export function barState(colors: BarColors, openBar: () => PhoneBar | undefined) {
	let asked: { readonly from: string; readonly to: string } | undefined;
	let sending = false;
	let shown: DrawnBar | "hidden" | "unknown" = "hidden";

	function wanted(keyboardOpen: boolean): DrawnBar | "hidden" {
		const bar = openBar();
		if (bar?.selected !== asked?.from) {
			asked = undefined;
		}
		if (bar === undefined || keyboardOpen || openDialog() !== undefined) {
			return "hidden";
		}
		const tabs = bar.tabs();
		const theme = pageTheme();
		return tabs.length === 0 ? "hidden" : { colors: colors[theme], dark: theme === "dark", selected: asked?.to ?? bar.selected, tabs };
	}
	return {
		forgetTap: () => {
			asked = undefined;
		},
		next: (keyboardOpen: boolean) => {
			const next = wanted(keyboardOpen);
			if (Equal.equals(next, shown)) {
				return undefined;
			}
			shown = next;
			sending = true;
			return next;
		},
		sent: () => {
			sending = false;
		},
		// A tap on the selected tab changes nothing on the phone and is the app's to answer. One more on a tab that the app has yet to follow to
		// is not, because an app may add a page to its history for each.
		tapped: (id: string): PhoneBar | undefined => {
			const bar = openBar();
			const awaited = asked?.from === bar?.selected ? asked?.to : undefined;
			if (bar === undefined || id === awaited) {
				return undefined;
			}
			if (awaited === undefined && id === bar.selected) {
				return bar;
			}
			asked = { from: bar.selected, to: id };
			shown = sending || typeof shown === "string" ? "unknown" : { ...shown, selected: id };
			return bar;
		},
		visible: () => shown !== "hidden",
	};
}
