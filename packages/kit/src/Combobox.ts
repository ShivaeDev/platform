import type { Html } from "effect/ui/html";
import { standsAs } from "#adapters/standsAs.ts";
import { trusted } from "#adapters/trusted.ts";
import { Field, type FieldOptions } from "#Field.ts";
import { Finder } from "#finding/Finder.ts";
import { offered, valuesOf } from "#finding/offered.ts";
import { nameOf } from "#naming/nameOf.ts";
import { aboutPick } from "#pressing/aboutPick.ts";
import type { Picking } from "#pressing/Pressing.ts";
import { picked } from "#pressing/picked.ts";
import type { Said } from "#Said.ts";

export type Findable<V> = readonly (readonly [value: V, words: string, more?: Said])[];

type Alike<C, V> = C extends readonly unknown[] ? readonly V[] : V;

// A stored value is often any `string` where the choices are written out. One that is not among them is shown as it is. A misspelt one is still refused.
type Stored<C, V> = [V] extends [string | null] ? (string extends (C extends readonly (infer E)[] ? E : C) ? C : never) : never;

export type ComboboxOptions<M, V, C, A, R> = FieldOptions &
	Picking<M, Alike<C, V>, A, R> & {
		// The names of those that cannot be picked here because something beside this has them, so whoever looks for one learns why.
		readonly elsewhere?: readonly string[] | undefined;
		readonly required?: boolean | undefined;
		readonly value: C & (NoInfer<V> | null | readonly NoInfer<V>[] | Stored<C, NoInfer<V>>);
	};

export function Combobox<M, const V extends number | string | null, const C, A = never, R = never>(
	h: Html.H<M>,
	words: string,
	choices: Findable<V>,
	{ elsewhere = [], error, hint, label, quiet, required, value, ...pick }: ComboboxOptions<M, V, C, A, R>,
) {
	const several = Array.isArray(value);
	const picking = { ...trusted<Picking<M, V | readonly V[], A, R>>(pick), value: trusted<V | readonly V[] | null>(value) };
	const among: readonly (V | readonly V[])[] = several ? [[]] : choices.map(([each]) => each);
	const about = picking.runs === undefined ? aboutPick(picking, among) : "";
	return picked<M, V | readonly V[], A, R, never>(h, words, picking, among, ({ busy, chosen, onPick }) => {
		const offer = offered<V>(choices, trusted<readonly V[]>([chosen].flat()));
		return Field(h, words, { error, hint, label, quiet }, (attributes) =>
			standsAs(
				h,
				Finder(h, {
					onEmit: ({ values }) => {
						const to = valuesOf<V>(values);
						return several ? onPick(to) : to.map((one) => onPick(one))[0];
					},
					props: {
						attributes: { ...attributes, "aria-busy": busy, "aria-required": required ? "true" : undefined },
						elsewhere,
						offered: offer,
						several,
					},
				}),
				nameOf(h, { about, kind: "find", said: "", words }),
			),
		);
	});
}
