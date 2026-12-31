import { stamp } from "#client/painting/canvases.ts";

type Brush = CanvasRenderingContext2D;

const AROUND = Math.PI * 2;

function round(brush: Brush, far: number) {
	brush.beginPath();
	brush.arc(0, 0, far, 0, AROUND);
}

function fills(brush: Brush, gradient: CanvasGradient, stops: readonly (readonly [number, string])[]) {
	for (const [at, colour] of stops) {
		gradient.addColorStop(at, colour);
	}
	brush.fillStyle = gradient;
}

function shadow(brush: Brush) {
	fills(brush, brush.createRadialGradient(0.1, 0.16, 0.8, 0.1, 0.16, 1.3), [
		[0, "#0a1214aa"],
		[1, "#0a121400"],
	]);
	brush.fillRect(-1.5, -1.5, 3, 3);
	brush.globalCompositeOperation = "destination-out";
	round(brush, 1);
	brush.fill();
	brush.globalCompositeOperation = "source-over";
}

function water(brush: Brush) {
	round(brush, 1);
	fills(brush, brush.createLinearGradient(-0.6, -0.8, 0.6, 0.9), [
		[0, "#0b161a5c"],
		[0.45, "#9fd4e808"],
		[1, "#c4eefa55"],
	]);
	brush.fill();
	fills(brush, brush.createRadialGradient(0, 0, 0.72, 0, 0, 1), [
		[0, "#d8f4ff00"],
		[1, "#d8f4ff44"],
	]);
	brush.fill();
}

function light(brush: Brush) {
	brush.strokeStyle = "#e6f8ffb0";
	brush.lineWidth = 0.05;
	brush.lineCap = "round";
	brush.beginPath();
	brush.arc(0, 0, 0.965, 0.15, 1.75);
	brush.stroke();
	brush.fillStyle = "#ffffffb0";
	brush.beginPath();
	brush.arc(-0.71, -0.17, 0.055, 0, AROUND);
	brush.fill();
	brush.fillStyle = "#fffffff0";
	brush.beginPath();
	brush.ellipse(-0.42, -0.5, 0.27, 0.12, -0.72, 0, AROUND);
	brush.fill();
}

// One drop of water of radius 1 in the middle of a square of 3, without what is seen through it.
export function glass(size: number) {
	return stamp(`glass ${size}`, size, size, (brush) => {
		brush.scale(size / 3, size / 3);
		brush.translate(1.5, 1.5);
		shadow(brush);
		water(brush);
		light(brush);
	});
}
