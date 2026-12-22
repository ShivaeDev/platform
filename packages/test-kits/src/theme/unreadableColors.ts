import { colorContrast, type Theme } from "#theme/colorContrast.ts";

const SURFACES = ["background", "card", "popover", "muted", "secondary", "accent", "input/0.3"];

type Pair = readonly [foreground: string, background: string];

function textPairs(theme: Theme, accents: readonly string[]): readonly Pair[] {
	const destructive = theme === "dark" ? "destructive/0.6" : "destructive";
	return [
		["card-foreground", "card"],
		["popover-foreground", "popover"],
		["primary-foreground", "primary"],
		["primary-foreground", "primary/0.9"],
		["secondary-foreground", "secondary"],
		["accent-foreground", "accent"],
		["background", "foreground"],
		["foreground/0.6", "muted"],
		["#ffffff", destructive],
		["#ffffff", "destructive/0.9"],
		...["destructive", ...accents].map((color): Pair => [color, `${color}/0.1 over muted/0.3`]),
		...SURFACES.flatMap((surface): Pair[] => [
			...["foreground", "muted-foreground", "destructive", ...accents].map((color): Pair => [color, surface]),
			["primary-foreground", `primary/0.9 over ${surface}`],
			["#ffffff", `${destructive} over ${surface}`],
			["#ffffff", `destructive/0.9 over ${surface}`],
		]),
	];
}

const focusPairs = SURFACES.flatMap((surface): Pair[] => [
	["ring", surface],
	["ring/0.5", surface],
]);

/** Lists the text colors below WCAG AA's 4.5:1 and the focus rings below its 3:1. `accents` names the app's own text tokens. */
export function unreadableColors(css: string, accents: readonly string[] = []) {
	return (["light", "dark"] as const).flatMap((theme) => {
		function below(minimum: number, pairs: readonly Pair[]) {
			return pairs.flatMap(([foreground, background]) => {
				const ratio = colorContrast(css, theme, foreground, background);
				return ratio < minimum ? [`${theme}: ${foreground} on ${background}: ${ratio.toFixed(2)}:1 (requires ${minimum}:1)`] : [];
			});
		}
		return [...below(4.5, textPairs(theme, accents)), ...below(3, focusPairs)];
	});
}
