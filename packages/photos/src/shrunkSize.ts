// Claude reads an image up to 2,576 px on its long edge and about 3.7 million pixels, and shrinks a larger one, so an assistant
// sees a photo exactly as it is kept.
export const LONGEST_EDGE = 2576;
const MOST_PIXELS = 3_600_000;

export function shrunkSize(width: number, height: number): { readonly height: number; readonly width: number } {
	const scale = Math.min(1, LONGEST_EDGE / Math.max(width, height), Math.sqrt(MOST_PIXELS / (width * height)));
	return { height: Math.max(1, Math.round(height * scale)), width: Math.max(1, Math.round(width * scale)) };
}
