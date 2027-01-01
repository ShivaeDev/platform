import { trusted } from "#adapters/trusted.ts";
import type { Findable } from "#Combobox.ts";
import { called, found } from "#finding/found.ts";

type Value = number | string | null;

export interface Item {
	readonly label: string;
	readonly more: string;
	readonly value: string;
}

export interface Offered {
	readonly called: (typed: string) => Item | undefined;
	readonly chosen: readonly Item[];
	readonly finds: (typed: string) => { readonly count: number; readonly items: readonly Item[] };
	readonly hasNone: boolean;
}

const MOST = 50;

// Effect's list knows its items by a text, so each value has one of its own: `null`, "" and "null" are three.
function keyOf(value: Value) {
	return JSON.stringify(value);
}

export function valuesOf<V extends Value>(keys: readonly string[]) {
	return keys.map((key) => trusted<V>(JSON.parse(key)));
}

// Only the few that are shown become items, because a form with twenty fields is drawn again for each letter typed in
// any of them. What is chosen and stands among the choices no more is called by its value, and is always among the first, so the arrow keys start from it.
export function offered<V extends Value>(choices: Findable<V>, values: readonly V[]): Offered {
	function itemOf([value, label, more]: Findable<V>[number]): Item {
		return { label, more: more || "", value: keyOf(value) };
	}
	function read() {
		return choices.map((choice) => ({ choice, label: choice[1], more: choice[2] || "" }));
	}
	const chosen = values.map((value) => itemOf(choices.find(([each]) => each === value) ?? [value, `${value ?? ""}`]));
	return {
		called: (typed) => {
			const one = called(read(), typed);
			return one && itemOf(one.choice);
		},
		chosen,
		finds: (typed) => {
			if (typed !== "") {
				const all = found(read(), typed);
				return { count: all.length, items: all.slice(0, MOST).map(({ choice }) => itemOf(choice)) };
			}
			const first = choices.slice(0, MOST);
			const far = chosen.filter((_, at) => values[at] !== null && !first.some(([each]) => each === values[at]));
			return { count: choices.length, items: [...far, ...first.map(itemOf)] };
		},
		hasNone: choices.some(([value]) => value === null),
	};
}
