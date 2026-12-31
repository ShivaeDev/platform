import type { Html } from "effect/ui/html";
import type { ReadMark } from "#readMarks.ts";
import { tint } from "#tint.ts";

// Looks like what it names, so that a name finds its line without its color.
export function swatch<M>(h: Html.H<M>, mark: ReadMark) {
	return tint(h.span.class("chart-swatch").attr("data-kind", mark.look.dashed === true ? "dashed" : mark.kind), mark);
}
