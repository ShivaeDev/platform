const made = new Map<string, HTMLCanvasElement>();

function sized(canvas: HTMLCanvasElement, width: number, height: number) {
	canvas.width = Math.max(1, Math.ceil(width));
	canvas.height = Math.max(1, Math.ceil(height));
	return canvas;
}

// Something that is painted once and laid down often, such as a cloud of spray.
export function stamp(key: string, width: number, height: number, paints: (brush: CanvasRenderingContext2D) => void) {
	const known = made.get(key);
	if (known !== undefined) {
		return known;
	}
	const canvas = sized(document.createElement("canvas"), width, height);
	const brush = canvas.getContext("2d");
	if (brush !== null) {
		paints(brush);
	}
	made.set(key, canvas);
	return canvas;
}

// An empty canvas to work on for a moment. It only grows, because a new size costs more than wiping it.
export function scratch(name: string, width: number, height: number) {
	const canvas = made.get(name) ?? document.createElement("canvas");
	made.set(name, canvas);
	if (canvas.width < width || canvas.height < height) {
		sized(canvas, Math.max(width, canvas.width), Math.max(height, canvas.height));
	}
	const brush = canvas.getContext("2d");
	brush?.reset();
	return brush;
}

export function cellOf(size: number) {
	return Math.ceil(size / 16) * 16;
}
