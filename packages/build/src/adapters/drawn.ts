import { Resvg } from "@resvg/resvg-js";
import { Effect } from "effect";
import satori, { type SatoriOptions } from "satori";
import { BuildFailure } from "#BuildFailure.ts";
import type { PictureElement } from "#defaultPicture.ts";

export function drawn(
	element: PictureElement,
	options: SatoriOptions,
): Effect.Effect<{ readonly colorAt: (x: number, y: number) => string; readonly png: Uint8Array }, BuildFailure> {
	return Effect.tryPromise({
		catch: (cause) => new BuildFailure({ message: cause instanceof Error ? cause.message : String(cause) }),
		try: async () => {
			const image = new Resvg(await satori(element, options)).render();
			const { height, pixels, width } = image;
			return {
				colorAt: (x, y) => {
					const at = 4 * (Math.floor(y * (height - 1)) * width + Math.floor(x * (width - 1)));
					return `#${pixels.subarray(at, at + 3).toString("hex")}`;
				},
				png: image.asPng(),
			};
		},
	});
}
