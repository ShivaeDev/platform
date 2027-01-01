const SPRITE_SIZE_STEP_PX = 16;
const canvasesByKey = new Map<string, HTMLCanvasElement>();

type Paint = (context: CanvasRenderingContext2D) => void;

// A picture for an intermediate step, valid until the next call with the same key. Its canvas may be larger than asked for, because clearing a
// canvas costs less than resizing it.
export function scratchCanvas(key: string, width: number, height: number, paint: Paint) {
	const canvas = canvasesByKey.get(key) ?? Object.assign(document.createElement("canvas"), { height: 0, width: 0 });
	canvasesByKey.set(key, canvas);
	if (canvas.width < width || canvas.height < height) {
		canvas.width = Math.max(width, canvas.width);
		canvas.height = Math.max(height, canvas.height);
	}
	const context = canvas.getContext("2d");
	if (context !== null) {
		context.reset();
		paint(context);
	}
	return canvas;
}

// A picture that is painted once for its key and then copied many times, such as a cloud of spray. Callers put the size in the key and
// round it with `roundUpToSpriteSize`, so that lines of nearly the same size share a picture.
export function cachedCanvas(key: string, width: number, height: number, paint: Paint) {
	return canvasesByKey.get(key) ?? scratchCanvas(key, width, height, paint);
}

export function roundUpToSpriteSize(sizePx: number) {
	return Math.ceil(sizePx / SPRITE_SIZE_STEP_PX) * SPRITE_SIZE_STEP_PX;
}
