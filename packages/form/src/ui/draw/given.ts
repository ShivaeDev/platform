import { Predicate } from "effect";
import type { View } from "effect/ui";
import type { Options } from "#ui/draw/Drawing.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import type { Pieces } from "#ui/draw/pieces.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { From } from "#ui/from.ts";
import type { Plan, Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { wordsFrom } from "#ui/schema/wordsFrom.ts";

export type Controls = Readonly<Record<string, unknown>>;
type CaseView = readonly [
	word: string,
	view: (fields: Controls, ui: Pieces<Values>) => View.Content<ViewMessage> | View.Children<ViewMessage, never> | null,
];

export interface Given {
	readonly from?: From<unknown, unknown> | undefined;
	readonly offered?: Offered | undefined;
	readonly options: Options;
	readonly words: Values;
}

function isOffered(given: unknown): given is Offered {
	return Array.isArray(given);
}

export function isOptions(given: unknown): given is Options {
	return Predicate.isObject(given) && !(given instanceof From);
}

export function isCaseView(given: unknown): given is CaseView {
	return Array.isArray(given) && Predicate.isFunction(given[1]);
}

// A row that somebody is still writing may lack its key or its name. Where nothing may be picked, the way back to nothing stands first.
export function offeredBy({ kind, nullable, optional }: Plan, pairs: Offered, nobody?: string): Offered {
	const whole = pairs.filter(([value, word]) => value !== undefined && word !== undefined);
	const isOpen = kind !== "many" && kind !== "list" && (nullable || optional);
	if (!whole.some(([value]) => value === null)) {
		return isOpen ? [[null, nobody ?? "None"], ...whole] : whole;
	}
	return nobody === undefined ? whole : whole.map((pair) => (pair[0] === null ? [null, nobody] : pair));
}

export function givenTo(plan: Plan, given: unknown, more: unknown): Given {
	const { kind, nullable } = plan;
	const last = isOptions(more) ? more : {};
	if (given instanceof From) {
		return { from: given, options: last, words: {} };
	}
	if (isOffered(given)) {
		return { offered: offeredBy(plan, given), options: last, words: {} };
	}
	return kind === "choice" || kind === "cases" || kind === "many" || (kind === "flag" && nullable)
		? { options: last, words: valuesIn(given) ?? {} }
		: { options: { ...(isOptions(given) ? given : {}), ...last }, words: {} };
}

const NOBODY_SAID = new Map<unknown, string>([
	[false, "No"],
	[null, "None"],
	[true, "Yes"],
]);

// What the view says, else what the schema says, else the value's own name.
export function wordFor(words: Values, value: unknown, titles?: ReadonlyMap<unknown, string>): string {
	const word = words[String(value)];
	if (isCaseView(word)) {
		return word[0];
	}
	return typeof word === "string"
		? word
		: (titles?.get(value) ?? NOBODY_SAID.get(value) ?? (typeof value === "string" ? wordsFrom(value) : String(value)));
}
