import { Predicate } from "effect";
import type { View } from "effect/ui";
import type { Options } from "#ui/draw/Drawing.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import type { Pieces } from "#ui/draw/pieces.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { Plan, Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import type { Money } from "#ui/types/Money.ts";

export type Controls = Readonly<Record<string, unknown>>;
type CaseView = readonly [
	word: string,
	view: (fields: Controls, ui: Pieces<Values>) => View.Content<ViewMessage> | View.Children<ViewMessage, never> | null,
];

// What the app wrote after a field's label, by what it says.
export interface Given {
	readonly offered?: Offered | undefined;
	readonly options: Options;
	readonly words: Values;
}

function isOffered(given: unknown): given is Offered {
	return Array.isArray(given);
}

function isOptions(given: unknown): given is Options {
	return Predicate.isObject(given);
}

// Words for an amount of money, such as `euros`. The boxes take numbers, so only the sign of the currency stands at the label.
function isMoney(given: unknown): given is Money {
	return Predicate.isFunction(given) && "unit" in given;
}

export function isCaseView(given: unknown): given is CaseView {
	return Array.isArray(given) && Predicate.isFunction(given[1]);
}

export function givenTo({ kind, nullable }: Plan, given: unknown, more: unknown): Given {
	const last = isOptions(more) ? more : {};
	if (isOffered(given)) {
		return { offered: given.filter(([value, word]) => value !== undefined && word !== undefined), options: last, words: {} };
	}
	if (isMoney(given)) {
		return { options: { ...last, money: given, unit: given.unit }, words: {} };
	}
	return kind === "choice" || kind === "cases" || kind === "many" || (kind === "flag" && nullable)
		? { options: last, words: valuesIn(given) ?? {} }
		: { options: isOptions(given) ? given : {}, words: {} };
}

export function wordFor(words: Values, value: unknown): string {
	const word = words[String(value)];
	if (isCaseView(word)) {
		return word[0];
	}
	return typeof word === "string" ? word : "";
}
