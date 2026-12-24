import { Resvg } from "@resvg/resvg-js";
import { Effect } from "effect";
import satori, { type SatoriOptions } from "satori";
import { BuildFailure } from "#BuildFailure.ts";
import type { PictureElement } from "#defaultPicture.ts";

export function pngOf(element: PictureElement, options: SatoriOptions): Effect.Effect<Uint8Array, BuildFailure> {
	return Effect.tryPromise({
		catch: (cause) => new BuildFailure({ message: cause instanceof Error ? cause.message : String(cause) }),
		try: async () => new Resvg(await satori(element, options)).render().asPng(),
	});
}
