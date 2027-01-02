import { Effect, Option } from "effect";
import { Renderer } from "effect/ui";

export function focusField(box: Renderer.Ref<HTMLDivElement>) {
	return Renderer.Refs.use((refs) => refs.lookup(box)).pipe(Effect.map(Option.map((drawn) => drawn.querySelector("input")?.focus())));
}
