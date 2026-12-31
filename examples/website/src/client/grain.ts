import { INK } from "#client/ink.ts";

type Colour = keyof typeof INK;

const TILE = 180;

// One tile of chalk dust for each colour. A line that is stroked with it looks grainy without a mask of its own.
export function grain(canvas: HTMLCanvasElement, ratio: number, ready: () => void) {
	const tiles = new Map<Colour, HTMLCanvasElement>();
	const dust = new Image();
	const source = /url\("(?<source>.*)"\)/su.exec(getComputedStyle(canvas).getPropertyValue("--grain"))?.groups?.source;
	dust.addEventListener("load", ready);
	dust.src = source ?? "";
	function tileOf(colour: Colour) {
		const known = tiles.get(colour);
		if (known !== undefined) {
			return known;
		}
		const tile = document.createElement("canvas");
		tile.width = TILE * ratio;
		tile.height = TILE * ratio;
		const brush = tile.getContext("2d");
		brush?.drawImage(dust, 0, 0, tile.width, tile.height);
		if (brush) {
			brush.globalCompositeOperation = "source-in";
			brush.fillStyle = INK[colour];
			brush.fillRect(0, 0, tile.width, tile.height);
		}
		tiles.set(colour, tile);
		return tile;
	}
	return (brush: CanvasRenderingContext2D, colour: Colour, scale: number) => {
		const pattern = dust.complete && dust.naturalWidth > 0 ? brush.createPattern(tileOf(colour), "repeat") : null;
		pattern?.setTransform(new DOMMatrix().scale(1 / scale));
		return pattern ?? INK[colour];
	};
}
