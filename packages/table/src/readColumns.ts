import type { Content, Look } from "#Look.ts";

interface Saying<M> {
	// A method, because each column only gets the kind of value it says.
	say: (value: unknown, row: object) => Content<M>;
}
type Words<M> = Readonly<Record<string, string>> | Saying<M>["say"];

export interface ReadColumn<M> {
	readonly look: Look<M>;
	readonly name: string;
	readonly show: (row: object) => Content<M>;
	readonly value: (row: object) => unknown;
}

const LOOKS: ReadonlySet<string> = new Set([
	"filters",
	"headed",
	"none",
	"phone",
	"sorted",
	"sorts",
	"wraps",
] satisfies readonly (keyof Look<never>)[]);

function isLook<M>(given: Look<M> | Words<M>): given is Look<M> {
	return typeof given === "object" && Object.keys(given).every((key) => LOOKS.has(key));
}

export function isColumn<M>(given: unknown): given is ReadColumn<M> {
	return typeof given === "object" && given !== null && "show" in given;
}

function isDrawn<M>(value: unknown): value is Content<M> {
	return typeof value !== "number" && value !== undefined;
}

export function ownColumn<M>(name: string, value: (row: object) => unknown, first: Look<M> | Words<M> = {}, last?: Look<M>): ReadColumn<M> {
	const words = isLook(first) ? undefined : first;
	const look = last ?? (isLook(first) ? first : {});
	function show(row: object) {
		const found = value(row) ?? undefined;
		if (found === undefined) {
			return look.none ?? "–";
		}
		if (words !== undefined) {
			return typeof words === "function" ? words(found, row) : words[`${found}`];
		}
		return isDrawn<M>(found) ? found : `${found}`;
	}
	return { look, name, show, value };
}

export function fieldsOf<M>(): object {
	return new Proxy(
		{},
		{
			get: (_, key) => (name: string, first?: Look<M> | Words<M>, last?: Look<M>) => ownColumn(name, (row) => Reflect.get(row, key), first, last),
		},
	);
}

// Text for the search and the filters: what the cell says, or its value where the cell draws something.
export function wordsOf<M>({ show, value }: ReadColumn<M>, row: object) {
	const drawn = show(row);
	if (typeof drawn === "string") {
		return drawn;
	}
	const found = value(row);
	return typeof found === "string" || typeof found === "number" ? `${found}` : "";
}
