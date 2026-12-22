export type Theme = "light" | "dark";

type Color = readonly [number, number, number];

function hex(value: string): Color {
	if (!/^#[0-9a-f]{6}$/iu.test(value)) {
		throw new Error(`Unsupported contrast color: ${value}`);
	}
	function channel(offset: number) {
		return Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
	}
	return [channel(1), channel(3), channel(5)];
}

function blend(top: Color, bottom: Color, alpha: number): Color {
	return [top[0] * alpha + bottom[0] * (1 - alpha), top[1] * alpha + bottom[1] * (1 - alpha), top[2] * alpha + bottom[2] * (1 - alpha)];
}

function luminance(color: Color) {
	function linear(channel: number) {
		return channel <= 0.040_45 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	}
	return 0.2126 * linear(color[0]) + 0.7152 * linear(color[1]) + 0.0722 * linear(color[2]);
}

// A color is a theme token or a hex literal, with an optional opacity, and what lies beneath it: "primary/0.9 over card".
export function colorContrast(css: string, theme: Theme, foreground: string, background: string) {
	function resolve(expression: string): Color {
		const [layer = "", underneath] = expression.split(" over ");
		const [name = "", opacity] = layer.split("/");
		const literal = name.startsWith("#") ? hex(name) : token(name);
		return opacity === undefined ? literal : blend(literal, underneath === undefined ? token("background") : resolve(underneath), Number(opacity));
	}
	function token(tokenName: string): Color {
		const declared = new RegExp(`--${tokenName}:\\s*light-dark\\((?<light>#[a-f0-9]{6}),\\s*(?<dark>#[a-f0-9]{6})\\)`, "iu").exec(css)?.groups?.[
			theme
		];
		if (declared === undefined) {
			throw new Error(`The stylesheet declares no --${tokenName} as light-dark(#rrggbb, #rrggbb)`);
		}
		return hex(declared);
	}
	const surface = resolve(background);
	const [name = "", opacity] = foreground.split("/");
	const ink = blend(resolve(name), surface, Number(opacity ?? 1));
	const [darker, lighter] = [luminance(ink), luminance(surface)].sort((a, b) => a - b);
	return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}
