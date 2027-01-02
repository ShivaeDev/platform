import { Effect } from "effect";
import { colorContrast, type Theme } from "#theme/colorContrast.ts";
import { hoveredPrimary } from "#theme/hoveredPrimary.ts";

const SURFACES = ["background", "card", "popover", "muted", "secondary", "accent"];

function surfacesOf(theme: Theme) {
	return theme === "dark" ? [...SURFACES, "input/0.3"] : SURFACES;
}

// Where a danger button stands. Under the pointer the dark theme gives it a stronger tint than any notice or badge has.
const BUTTON_SURFACES = ["background", "card", "popover"];

type Pair = readonly [foreground: string, background: string];

function textPairs(theme: Theme, accents: readonly string[]): readonly Pair[] {
	return [
		["card-foreground", "card"],
		["popover-foreground", "popover"],
		["primary-foreground", "primary"],
		["secondary-foreground", "secondary"],
		["accent-foreground", "accent"],
		["background", "foreground"],
		...accents.map((color): Pair => [color, `${color}/0.1 over muted/0.3`]),
		...surfacesOf(theme).flatMap((surface): Pair[] => [
			...["foreground", "muted-foreground", "destructive", ...accents].map((color): Pair => [color, surface]),
			["destructive", `destructive/0.2 over ${surface}`],
		]),
		...(theme === "dark" ? BUTTON_SURFACES : []).map((surface): Pair => ["destructive", `destructive/0.3 over ${surface}`]),
	];
}

function focusPairs(theme: Theme) {
	return surfacesOf(theme).map((surface): Pair => ["ring", surface]);
}

// WCAG AA asks 4.5:1 of text and 3:1 of a focus ring.
export const unreadableColors = Effect.fn("Theme.unreadableColors")(function* (css: string, accents: readonly string[] = []) {
	const unreadable: string[] = [];
	for (const theme of ["light", "dark"] as const) {
		for (const [minimum, pairs] of [
			[4.5, [...textPairs(theme, accents), ["primary-foreground", yield* hoveredPrimary(css, theme)]]],
			[3, focusPairs(theme)],
		] as const) {
			for (const [foreground, background] of pairs) {
				const ratio = yield* colorContrast(css, theme, foreground, background);
				if (ratio < minimum) {
					unreadable.push(`${theme}: ${foreground} on ${background}: ${ratio.toFixed(2)}:1 (requires ${minimum}:1)`);
				}
			}
		}
	}
	return unreadable;
});
