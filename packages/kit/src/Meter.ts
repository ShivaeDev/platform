import type { Html } from "effect/ui/html";
import { idOf } from "#naming/idOf.ts";
import type { Said } from "#Said.ts";

export interface MeterOptions {
	readonly label?: "hidden" | undefined;
	readonly max: number;
	// The value as somebody would say it, "7 of 12". Without it a screen reader says how many percent.
	readonly says?: Said;
	readonly value: number;
}

// How much of something is there or done. Returns the bar, which has the color of its text.
export function Meter<M>(h: Html.H<M>, words: string, { label, max, says, value }: MeterOptions) {
	const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
	const id = idOf(h, "meter", words);
	return h.div
		.class("kit-meter-bar")
		.attrs({
			"aria-labelledby": id,
			"aria-valuemax": `${max}`,
			"aria-valuemin": "0",
			"aria-valuenow": `${Math.min(Math.max(value, 0), max)}`,
			"aria-valuetext": says || undefined,
			role: "meter",
		})
		.children(h.div.class("kit-meter-fill").style({ inlineSize: `${share * 100}%` }))
		.forward((bar) =>
			h.div
				.class("kit-meter")
				.children(
					h.div
						.class(label === "hidden" ? "kit-hidden" : "kit-meter-words")
						.children(h.span.attr("id", id).children(words), says && h.span.class("kit-meter-says").attr("aria-hidden", "true").children(says)),
					bar,
				),
		);
}
