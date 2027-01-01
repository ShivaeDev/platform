import type { Html } from "effect/ui/html";
import { standsAs } from "#adapters/standsAs.ts";
import { nameOf } from "#naming/nameOf.ts";
import { wordsOf } from "#naming/wordsOf.ts";
import { Section } from "#opening/Section.ts";
import { type RowWords, rowWords } from "#rowWords.ts";

// Returns the `<details>`, and its children open below its words. `.open(true)` opens it the first time, and after that it is the person's.
export function Details<M>(h: Html.H<M>, words: string, said: RowWords<M> = {}) {
	const { attributes, contents } = rowWords(h, words, said, true);
	return h.details
		.class("kit-details")
		.children(
			h.summary
				.class("kit-list-row")
				.attrs(attributes)
				.children(...contents),
		)
		.forward((details) => {
			// Rows often have the same words, so what stands in one tells it from the others.
			const name = nameOf(h, { about: details.elementKey ?? "", kind: "details", said: wordsOf(details), words });
			return standsAs(h, Section(h, { props: { open: details.elementProps.open === true }, view: ({ root }) => root(details) }), name);
		});
}
