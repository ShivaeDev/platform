import { cachedCanvas } from "#client/painting/canvases.ts";

const FULL_CIRCLE = Math.PI * 2;
export const DROP_PICTURE_SIZE_IN_RADII = 3;

function traceCircle(context: CanvasRenderingContext2D, radius: number) {
	context.beginPath();
	context.arc(0, 0, radius, 0, FULL_CIRCLE);
}

function withStops(gradient: CanvasGradient, stops: readonly (readonly [position: number, colour: string])[]) {
	for (const [position, colour] of stops) {
		gradient.addColorStop(position, colour);
	}
	return gradient;
}

function paintShadowAround(context: CanvasRenderingContext2D) {
	context.fillStyle = withStops(context.createRadialGradient(0.1, 0.16, 0.8, 0.1, 0.16, 1.3), [
		[0, "#0a1214aa"],
		[1, "#0a121400"],
	]);
	context.fillRect(-DROP_PICTURE_SIZE_IN_RADII / 2, -DROP_PICTURE_SIZE_IN_RADII / 2, DROP_PICTURE_SIZE_IN_RADII, DROP_PICTURE_SIZE_IN_RADII);
	context.globalCompositeOperation = "destination-out";
	traceCircle(context, 1);
	context.fill();
	context.globalCompositeOperation = "source-over";
}

function paintWater(context: CanvasRenderingContext2D) {
	traceCircle(context, 1);
	context.fillStyle = withStops(context.createLinearGradient(-0.6, -0.8, 0.6, 0.9), [
		[0, "#0b161a5c"],
		[0.45, "#9fd4e808"],
		[1, "#c4eefa55"],
	]);
	context.fill();
	context.fillStyle = withStops(context.createRadialGradient(0, 0, 0.72, 0, 0, 1), [
		[0, "#d8f4ff00"],
		[1, "#d8f4ff44"],
	]);
	context.fill();
}

function paintReflections(context: CanvasRenderingContext2D) {
	context.strokeStyle = "#e6f8ffb0";
	context.lineWidth = 0.05;
	context.lineCap = "round";
	context.beginPath();
	context.arc(0, 0, 0.965, 0.15, 1.75);
	context.stroke();
	context.fillStyle = "#ffffffb0";
	context.beginPath();
	context.arc(-0.71, -0.17, 0.055, 0, FULL_CIRCLE);
	context.fill();
	context.fillStyle = "#fffffff0";
	context.beginPath();
	context.ellipse(-0.42, -0.5, 0.27, 0.12, -0.72, 0, FULL_CIRCLE);
	context.fill();
}

// A see-through water drop with its shadow, to lay over the chalk that it covers. All lengths are in radii of the drop, which sits in
// the middle of a square picture with room for the shadow.
export function paintedWaterDrop(pictureSizePx: number) {
	return cachedCanvas(`water drop ${pictureSizePx}`, pictureSizePx, pictureSizePx, (context) => {
		context.scale(pictureSizePx / DROP_PICTURE_SIZE_IN_RADII, pictureSizePx / DROP_PICTURE_SIZE_IN_RADII);
		context.translate(DROP_PICTURE_SIZE_IN_RADII / 2, DROP_PICTURE_SIZE_IN_RADII / 2);
		paintShadowAround(context);
		paintWater(context);
		paintReflections(context);
	});
}
