import { Effect } from "effect";
import { type Color, colorOf, linear, type Theme } from "#theme/colorContrast.ts";

// Lightness as CSS has it in oklch(), from 0 for black to 1 for white.
function lightness(color: Color) {
	const [red, green, blue] = [linear(color[0]), linear(color[1]), linear(color[2])];
	return (
		0.210_454 * Math.cbrt(0.412_221 * red + 0.536_333 * green + 0.051_446 * blue)
		+ 0.793_618 * Math.cbrt(0.211_903 * red + 0.6807 * green + 0.107_397 * blue)
		- 0.004_072 * Math.cbrt(0.088_302 * red + 0.281_719 * green + 0.629_979 * blue)
	);
}

// What a main button looks like under the pointer, as `kit.css` mixes it: away from its words, and the other way where there is no room.
export const hoveredPrimary = Effect.fnUntraced(function* (css: string, theme: Theme) {
	const towards = lightness(yield* colorOf(css, theme, "primary")) < (theme === "light" ? 0.3 : 0.95) ? "#ffffff" : "#000000";
	return `primary/0.8 over ${towards}`;
});
