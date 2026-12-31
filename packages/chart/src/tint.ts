import type { Html } from "effect/ui/html";
import type { ReadMark } from "#readMarks.ts";

interface Styled<E> {
	readonly attr: (name: "data-series", value: string) => { readonly style: (style: Html.Style) => E };
}

// The style sheet gives a mark its own color, and what is no color, such as a picture or a word a model made up, leaves it that.
// It stands last, so that an open bracket takes nothing with it, and behind a semicolon it could move the mark over the page.
export function tint<E>(element: Styled<E>, { color, series }: ReadMark, style: Html.Style = {}) {
	return element.attr("data-series", `${series}`).style({ ...style, color: color?.includes(";") === true ? undefined : color });
}
