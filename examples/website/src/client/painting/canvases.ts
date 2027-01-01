const SPRITE_SIZE_STEP_PX = 16;
const canvasesByKey = new Map<string, HTMLCanvasElement>();

function setCanvasSize(canvas: HTMLCanvasElement, width: number, height: number) {
	canvas.width = Math.max(1, Math.ceil(width));
	canvas.height = Math.max(1, Math.ceil(height));
}

// A picture that is painted once for its key and then copied many times, such as a cloud of spray. Callers put the size in the key and
// round it with `roundUpToSpriteSize`, so that lines of nearly the same size share a picture.
export function cachedCanvas(key: string, width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
	const cached = canvasesByKey.get(key);
	if (cached !== undefined) {
		return cached;
	}
	const canvas = document.createElement("canvas");
	setCanvasSize(canvas, width, height);
	const context = canvas.getContext("2d");
	if (context !== null) {
		paint(context);
	}
	canvasesByKey.set(key, canvas);
	return canvas;
}

// An empty canvas for an intermediate step, valid until the next call with the same key. It may be larger than asked for, because
// clearing a canvas costs less than resizing it.
export function scratchContext(key: string, width: number, height: number) {
	const canvas = canvasesByKey.get(key) ?? document.createElement("canvas");
	canvasesByKey.set(key, canvas);
	if (canvas.width < width || canvas.height < height) {
		setCanvasSize(canvas, Math.max(width, canvas.width), Math.max(height, canvas.height));
	}
	const context = canvas.getContext("2d");
	context?.reset();
	return context;
}

export function roundUpToSpriteSize(sizePx: number) {
	return Math.ceil(sizePx / SPRITE_SIZE_STEP_PX) * SPRITE_SIZE_STEP_PX;
}
