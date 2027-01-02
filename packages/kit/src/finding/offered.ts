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

function keyOf(value: Value) {
	return JSON.stringify(value);
}

export function valuesOf<V extends Value>(keys: readonly string[]) {
	return keys.map((key) => trusted<V>(JSON.parse(key)));
}

// Only the few that are shown become items, because a form with twenty fields is drawn again for each letter typed in
// any of them. What is chosen and stands among the choices no more is called by its value, and is always among the first, so the arrow keys start
// from it. Two of one name are told apart also once one of them is picked.
function read<V extends Value>(choices: Findable<V>, values: readonly V[]): Offered {
	function itemOf([value, label, more]: Findable<V>[number]): Item {
		return { label, more: more || "", value: keyOf(value) };
	}
	function names() {
		return choices.map((choice) => ({ choice, label: choice[1], more: choice[2] || "" }));
	}
	function pickOf(value: V): Item {
		const [, label, more] = choices.find(([each]) => each === value) ?? [value, `${value ?? ""}`];
		const isTwin = more && choices.some(([each, other]) => each !== value && other === label);
		return itemOf(isTwin ? [value, `${label}, ${more}`] : [value, label, more]);
	}
	const chosen = values.map(pickOf);
	return {
		called: (typed) => {
			const one = called(names(), typed);
			return one && itemOf(one.choice);
		},
		chosen,
		finds: (typed) => {
			if (typed !== "") {
				const all = found(names(), typed);
				return { count: all.length, items: all.slice(0, MOST).map(({ choice }) => itemOf(choice)) };
			}
			const first = choices.slice(0, MOST);
			const far = chosen.filter((_, at) => values[at] !== null && !first.some(([each]) => each === values[at]));
			return { count: choices.length, items: [...far, ...first.map(itemOf)] };
		},
		hasNone: choices.some(([value]) => value === null),
	};
}

const known = new WeakMap<object, Map<string, Offered>>();

// The same for the same choices, so that of forty fields that offer them only the one in which somebody types is drawn again.
export function offered<V extends Value>(choices: Findable<V>, values: readonly V[]): Offered {
	const before = known.get(choices) ?? new Map<string, Offered>();
	const key = JSON.stringify(values);
	const all = before.get(key) ?? read(choices, values);
	known.set(choices, before.set(key, all));
	return all;
}
