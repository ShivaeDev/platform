import { INK } from "#client/ink.ts";

type Colour = keyof typeof INK;

const TILE = 180;
const KINDS = { chalk: "--grain", pencil: "--grain-pencil", side: "--grain-side" };
type Kind = keyof typeof KINDS;

function dustOf(canvas: HTMLCanvasElement, kind: Kind, ready: () => void) {
	const dust = new Image();
	const source = /url\("(?<source>.*)"\)/su.exec(getComputedStyle(canvas).getPropertyValue(KINDS[kind]))?.groups?.source;
	dust.addEventListener("load", ready);
	dust.src = source ?? "";
	return dust;
}

// One tile of chalk dust for each colour. A line that is stroked with it looks grainy without a mask of its own.
export function grain(canvas: HTMLCanvasElement, ratio: number, ready: () => void) {
	const tiles = new Map<string, HTMLCanvasElement>();
	const dusts = { chalk: dustOf(canvas, "chalk", ready), pencil: dustOf(canvas, "pencil", ready), side: dustOf(canvas, "side", ready) };
	function tileOf(colour: Colour, kind: Kind) {
		const known = tiles.get(`${kind} ${colour}`);
		if (known !== undefined) {
			return known;
		}
		const tile = document.createElement("canvas");
		tile.width = TILE * ratio;
		tile.height = TILE * ratio;
		const brush = tile.getContext("2d");
		brush?.drawImage(dusts[kind], 0, 0, tile.width, tile.height);
		if (brush) {
			brush.globalCompositeOperation = "source-in";
			brush.fillStyle = INK[colour];
			brush.fillRect(0, 0, tile.width, tile.height);
		}
		tiles.set(`${kind} ${colour}`, tile);
		return tile;
	}
	return (brush: CanvasRenderingContext2D, colour: Colour, scale: number, kind: Kind) => {
		const isReady = dusts[kind].complete && dusts[kind].naturalWidth > 0;
		const pattern = isReady ? brush.createPattern(tileOf(colour, kind), "repeat") : null;
		pattern?.setTransform(new DOMMatrix().scale(1 / scale));
		return pattern ?? INK[colour];
	};
}
