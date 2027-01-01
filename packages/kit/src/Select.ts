import type { Html } from "effect/ui/html";
import type { Pairs } from "#Choices.ts";
import { Field, type FieldOptions } from "#Field.ts";
import type { Picking } from "#pressing/Pressing.ts";
import { picked } from "#pressing/picked.ts";
import { SelectBox } from "#SelectBox.ts";

export type SelectOptions<M, V, A, R> = FieldOptions &
	Picking<M, V, A, R> & {
		// `null` until somebody picked.
		readonly value: NoInfer<V> | null;
	};

// One of many, as a list that opens. It takes what `Choices` takes.
export function Select<M, const V extends number | string | null, A = never, R = never>(
	h: Html.H<M>,
	words: string,
	choices: Pairs<V>,
	{ error, hint, label, ...pick }: SelectOptions<M, V, A, R>,
) {
	const field = { error, hint, label };
	return SelectBox(h)
		.children(choices.map(([value, word]) => h.option.key(`${value}`).attr("value", textOf(value)).children(word)))
		.forward((select) =>
			picked<M, V, A, R, never>(
				h,
				words,
				pick,
				choices.map(([each]) => each),
				({ busy, chosen, onPick }) => {
					const drawn = select
						.attr("aria-busy", busy)
						.value(textOf(chosen))
						.on("change", ({ value }) => {
							const found = choices.find(([each]) => textOf(each) === value);
							return found === undefined ? undefined : onPick(found[0]);
						});
					return Field(h, words, field, (attributes) => drawn.attrs(attributes));
				},
			),
		);
}

function textOf(value: number | string | null) {
	return value === null ? "" : `${value}`;
}
