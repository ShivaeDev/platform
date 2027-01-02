import { Data, Effect } from "effect";

export type Theme = "light" | "dark";

export type Color = readonly [number, number, number];

export class MissingThemeColor extends Data.TaggedError("MissingThemeColor")<{
	readonly token: string;
}> {
	override get message(): string {
		return `The stylesheet declares no --${this.token} as light-dark(#rrggbb, #rrggbb)`;
	}
}

function rgb(hex: string): Color {
	function channel(offset: number) {
		return Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
	}
	return [channel(1), channel(3), channel(5)];
}

function blend(top: Color, bottom: Color, alpha: number): Color {
	return [top[0] * alpha + bottom[0] * (1 - alpha), top[1] * alpha + bottom[1] * (1 - alpha), top[2] * alpha + bottom[2] * (1 - alpha)];
}

export function linear(channel: number) {
	return channel <= 0.040_45 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(color: Color) {
	return 0.2126 * linear(color[0]) + 0.7152 * linear(color[1]) + 0.0722 * linear(color[2]);
}

export function colorOf(css: string, theme: Theme, name: string): Effect.Effect<Color, MissingThemeColor> {
	if (name.startsWith("#")) {
		return Effect.succeed(rgb(name));
	}
	const declaration = new RegExp(`--${name}:\\s*light-dark\\((?<light>#[a-f0-9]{6}),\\s*(?<dark>#[a-f0-9]{6})\\)`, "iu").exec(css);
	const declared = declaration?.groups?.[theme];
	return declared === undefined ? Effect.fail(new MissingThemeColor({ token: name })) : Effect.succeed(rgb(declared));
}

// A color is a theme token or a hex literal, with an optional opacity, and what lies beneath it: "primary/0.9 over card".
export const colorContrast = Effect.fnUntraced(function* (css: string, theme: Theme, foreground: string, background: string) {
	function color(name: string) {
		return colorOf(css, theme, name);
	}
	const painted = Effect.fnUntraced(function* (expression: string): Effect.fn.Return<Color, MissingThemeColor> {
		const [layer = "", beneath = "background"] = expression.split(" over ");
		const [name = "", opacity] = layer.split("/");
		const top = yield* color(name);
		return opacity === undefined ? top : blend(top, yield* painted(beneath), Number(opacity));
	});
	const surface = yield* painted(background);
	const [ink = "", opacity = "1"] = foreground.split("/");
	const lights = [luminance(blend(yield* color(ink), surface, Number(opacity))), luminance(surface)];
	return (Math.max(...lights) + 0.05) / (Math.min(...lights) + 0.05);
});
