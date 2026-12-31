import { Predicate } from "effect";
import { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export type Drawable<M, R = never> = View.Content<M, R> | false | null | string;

export type Drawing<M, R = never> = Drawable<M, R> | readonly (Drawable<M, R> | readonly Drawable<M, R>[])[];

function isContent<M, R>(drawn: Drawing<M, R>): drawn is View.Content<M, R> {
	return View.isElementBuilder(drawn) || Predicate.hasProperty(drawn, "_tag");
}

function isList<M, R>(drawn: Drawing<M, R>): drawn is Exclude<Drawing<M, R>, Drawable<M, R>> {
	return Array.isArray(drawn);
}

function elementOf<M, R>(drawn: Drawing<M, R>) {
	const node = isContent(drawn) ? View.toNode(drawn) : undefined;
	return node?._tag === "Element" ? node : undefined;
}

const TAKES_WORDS = new Set(["article", "div", "li", "main", "section"]);

// Elements without a key are told apart by their position, so a piece that is not there leaves a mark. Without it a list that appears above a
// form would start that form again.
function pieces<M>(h: Html.H<M>, drawn: Drawing<M>) {
	return (isList(drawn) ? drawn : [drawn]).map((piece) => (piece === false || piece === null ? h.span.attr("hidden", "") : piece));
}

// Effect UI draws a component as one element. A view that draws one stays as it is, so a part can be a row of a list or a table. Anything else
// gets a box that nobody sees. `unseen` is for a screen reader and goes where words may stand.
export function oneElement<M>(h: Html.H<M>, drawn: Drawing<M>, unseen: View.Content<M> | false): View.Content<M> {
	const one = elementOf(drawn);
	if (one === undefined) {
		return h.div.attr("style", "display:contents").children(...pieces(h, drawn), unseen);
	}
	return unseen !== false && TAKES_WORDS.has(one.tag) ? { ...one, children: [...one.children, View.toNode(unseen)] } : one;
}
