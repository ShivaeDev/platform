import { DateTime, Option } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import { valueAt } from "#ui/schema/valuesIn.ts";
import { kindOf } from "#ui/sheet/cells/kindOf.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import type { Found } from "#ui/sheet/readRows.ts";

const SAMPLED = 30;
const FIRST_FACTS = 4;
const NOTHING = "–";

type Shown = Pick<Found, "from" | "rows">;

function shownNumber(value: number, { money, plan }: Column) {
	if (money !== undefined) {
		return money(value);
	}
	const unit = plan.kind === "text" ? (plan.unit ?? "") : "";
	return `${value.toLocaleString(undefined, { maximumFractionDigits: 20 })}${unit === "%" || unit === "" ? unit : ` ${unit}`}`;
}

function inWords(value: unknown, zone: string | undefined) {
	return Option.match(DateTime.make(value instanceof Date ? value : String(value)), {
		onNone: () => String(value),
		onSome: (at) => DateTime.format(at, { dateStyle: "long", timeZone: zone ?? "UTC", ...(zone !== undefined && { timeStyle: "short" }) }),
	});
}

function shownValue(column: Column, value: unknown): string {
	const { plan, words, zone } = column;
	const word = words?.get(value);
	if (word !== undefined) {
		return word;
	}
	if (value === null || value === undefined || value === "") {
		return NOTHING;
	}
	if (Array.isArray(value)) {
		return value.map((each) => words?.get(each) ?? String(each)).join(", ") || NOTHING;
	}
	if (typeof value === "boolean") {
		return value ? "Yes" : "No";
	}
	if (typeof value === "number") {
		return shownNumber(value, column);
	}
	const kind = kindOf(plan);
	return kind === "moment" || kind === "day" ? inWords(value, kind === "moment" ? zone : undefined) : String(value);
}

function factsOf(columns: readonly Column[], row: Values) {
	return columns.map((column) => [column.name, shownValue(column, valueAt(row, column.path))] as const);
}
function filled(facts: ReturnType<typeof factsOf>) {
	return facts.filter(([, words]) => words !== NOTHING);
}

// One line as the app will hold it, by which a person sees whether the file was read right. The fullest of the first ones shows the most.
export function exampleOf(columns: readonly Column[], { from, rows }: Shown) {
	const shown = rows.slice(0, SAMPLED).map((row) => factsOf(columns, row));
	const counts = shown.map((facts) => filled(facts).length);
	const place = counts.indexOf(Math.max(...counts));
	return { facts: shown[place] ?? [], line: from[place] ?? 0 };
}

// A list often ends with a total that nothing in the file marks as one.
export function lastOf(columns: readonly Column[], { from, rows }: Shown) {
	const last = rows.length > 1 ? rows.at(-1) : undefined;
	if (last === undefined) {
		return [];
	}
	const words = filled(factsOf(columns, last)).slice(0, FIRST_FACTS);
	return [`The last one is line ${from.at(-1)}: ${words.map(([name, word]) => `${name} ${word}`).join(" · ")}.`];
}
