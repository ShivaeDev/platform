import { PIECE_MS } from "#client/drawing.ts";
import { apartOn } from "#client/tunnel/along.ts";
import { digs } from "#client/tunnel/digs.ts";
import { heightOn, path, walker } from "#client/tunnel/path.ts";

// A piece falls from where it was drawn, so the canvas begins above the tunnel.
const SKY = 240;

export function laidOut(canvas: HTMLCanvasElement) {
	const width = canvas.parentElement?.clientWidth ?? 0;
	const height = heightOn(width) + SKY;
	const ratio = Math.min(2, window.devicePixelRatio);
	canvas.width = width * ratio;
	canvas.height = height * ratio;
	canvas.style.height = `${height}px`;
	const points = path(width).map(([x, y]) => [x, y + SKY] as const);
	const way = walker(points);
	const far = Math.min(9.5, Math.max(4.5, apartOn(way.length, PIECE_MS / 1000) * 0.56));
	const ground = document.createElement("canvas");
	ground.width = canvas.width;
	ground.height = canvas.height;
	const brush = ground.getContext("2d");
	if (brush !== null) {
		brush.scale(ratio, ratio);
		brush.lineCap = "round";
		brush.lineJoin = "round";
		digs(brush, points, far * 4.2);
	}
	return { far, ground, height, points, ratio, way, width };
}
