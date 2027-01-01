import { Mount, type View } from "effect/ui";
import { Html, HtmlMount } from "effect/ui/html";
import { wide } from "#client/scenes/scenes.ts";
import type { PARTS } from "#modules/chalk/shapes.ts";

type Part = (typeof PARTS)[number];

export const Secret = Html.ref("Secret", "section");

interface Depths<M, R1, R2> {
	readonly isFound: boolean;
	readonly looks: (isSeen: boolean) => M;
	readonly secret: View.Content<M, R1>;
	readonly sheet: (part: Part) => View.Content<M, R2>;
	readonly tunnel: View.Content<M, R1>;
}

// What lies below the flower. Nobody hears of it before they have drawn one.
export function depths<M, R1, R2>(h: Html.H<M>, { isFound, looks, secret, sheet, tunnel }: Depths<M, R1, R2>) {
	return [
		h.section
			.key("secret")
			.ref(Secret)
			.class("scene", "secret", isFound && "found")
			.children(
				wide(h, "edge", 140),
				wide(h, "ground", 300),
				secret,
				h.span.class("finds").onMount(HtmlMount.OnScreen({}).pipe(Mount.map(looks))),
				sheet("secret-words"),
				sheet("secret-stage"),
			),
		h.section.key("tunnel").class("scene", "tunnel").children(tunnel, sheet("tunnel-words"), sheet("tunnel-stage")),
	];
}
