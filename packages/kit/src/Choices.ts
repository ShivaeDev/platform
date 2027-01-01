import type { Html } from "effect/ui/html";
import { Choice } from "#Choice.ts";
import type { FieldNotes } from "#fieldNotes.ts";
import { Group } from "#Group.ts";
import { idOf } from "#naming/idOf.ts";
import type { Picking } from "#pressing/Pressing.ts";
import { picked } from "#pressing/picked.ts";

// Pairs and not a record, because the formatter sorts the keys of a record.
export type Pairs<V> = readonly (readonly [value: V, words: string])[];

export type ChoicesOptions<M, V, A, R> = FieldNotes & Picking<M, V, A, R> & { readonly value: NoInfer<V> };

// One of several, as a bar. Its words are for a screen reader, and in a list they stand before it.
export function Choices<M, const V extends number | string | null, A = never, R = never>(
	h: Html.H<M>,
	words: string,
	choices: Pairs<V>,
	{ error, hint, ...pick }: ChoicesOptions<M, V, A, R>,
) {
	const group = idOf(h, "choices", words);
	return Group(h, words, { error, hint, joined: true, label: "hidden", one: true }).forward((bar) =>
		picked<M, V, A, R, never>(
			h,
			words,
			pick,
			choices.map(([each]) => each),
			({ busy, chosen, onPick }) =>
				bar.attr("aria-busy", busy).children(
					choices.map(([value, word]) =>
						Choice(h, word, { group })
							.key(`${value}`)
							.checked(value === chosen)
							.on("change", () => onPick(value)),
					),
				),
		),
	);
}
