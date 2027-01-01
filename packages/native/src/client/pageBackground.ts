import * as Hex from "effect/encoding/Hex";

const NOTHING = "rgba(0, 0, 0, 0)";

const OPAQUE = /^rgb\((?<red>\d+), (?<green>\d+), (?<blue>\d+)\)$/u;

function hex(channels: Iterable<number>): string {
	return `#${Hex.encode(Uint8Array.from(channels))}`;
}

// A browser keeps a color such as oklch() as it was written and leaves a transparent one open, so it draws the color to say what it is.
// Without a canvas nobody can say, and Android ends an app that names a color it cannot read, so the page keeps what is behind it.
function drawn(color: string, behind: string): string {
	const canvas = document.createElement("canvas").getContext("2d");
	if (canvas === null) {
		return behind;
	}
	for (const layer of [behind, color]) {
		canvas.fillStyle = layer;
		canvas.fillRect(0, 0, 1, 1);
	}
	return hex(canvas.getImageData(0, 0, 1, 1).data.subarray(0, 3));
}

// The color the browser gives the page where nothing is drawn, as #rrggbb: that of <html>, or of <body> while <html> has none. A page
// without either shows what is behind it.
export function pageBackground(behind: string): string {
	const color = [document.documentElement, document.body]
		.map((element) => window.getComputedStyle(element).backgroundColor)
		.find((each) => each !== "" && each !== "transparent" && each !== NOTHING);
	if (color === undefined) {
		return behind;
	}
	const channels = OPAQUE.exec(color)?.groups;
	return channels === undefined ? drawn(color, behind) : hex(Object.values(channels).map(Number));
}
