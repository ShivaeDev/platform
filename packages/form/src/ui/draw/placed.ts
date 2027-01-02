import type { Drawing } from "#ui/draw/Drawing.ts";

// A field that the view writes itself is none that `rest` draws.
export function placed({ byItself, drawn }: Drawing, path: string) {
	if (byItself !== true) {
		drawn.hand.add(path);
	}
}
