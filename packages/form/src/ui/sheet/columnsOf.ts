import { Equal } from "effect";
import type { Group, Plan } from "#ui/schema/Plan.ts";
import type { Choices } from "#ui/types/Choices.ts";
import type { Money } from "#ui/types/RowFields.ts";

// The word of each value that a column takes. A form says them as `{ coach: "Coach" }` or as pairs.
export type Words = ReadonlyMap<unknown, string> | undefined;

export interface Column {
	readonly money: Money | undefined;
	readonly name: string;
	readonly path: string;
	readonly plan: Plan;
	readonly words: Words;
	readonly zone: string;
}

type Written = Choices<unknown> | Money | Readonly<Record<string, string>>;

function wordsIn(plan: Plan, written: Choices<unknown> | Readonly<Record<string, string>>): Words {
	if (Array.isArray(written)) {
		return new Map(written);
	}
	const values = "choices" in plan ? plan.choices : [true, false];
	return new Map(
		[...values, null].flatMap((value) => Object.entries(written).flatMap(([key, word]) => (key === `${value}` ? [[value, word] as const] : []))),
	);
}

function saidBy(plan: Plan, written: Written | undefined): Pick<Column, "money" | "words" | "zone"> {
	if (typeof written === "function") {
		return { money: written, words: undefined, zone: "UTC" };
	}
	if (written === undefined || plan.kind === "moment") {
		return { money: undefined, words: undefined, zone: written !== undefined && "zone" in written ? written.zone : "UTC" };
	}
	return { money: undefined, words: wordsIn(plan, written), zone: "UTC" };
}

export function columnsOf(group: Group, view: (row: never) => readonly unknown[]): readonly Column[] {
	function fields(inside: Group, prefix: string): object {
		return Object.fromEntries(
			inside.map(([name, plan]) => {
				const path = prefix + name;
				return [
					name,
					plan.kind === "group"
						? fields(plan.fields, `${path}.`)
						: (heading: string, written?: Written): Column => ({ name: heading, path, plan, ...saidBy(plan, written) }),
				];
			}),
		);
	}
	return Reflect.apply(view, undefined, [fields(group, "")]);
}

// An app may write its money function anew for each picture, and nothing has changed while the currency is the same.
export function areSame(columns: readonly Column[], others: readonly Column[]) {
	const [one, other] = [columns, others].map((all) => all.map(({ money, ...rest }) => ({ ...rest, currency: money?.currency })));
	return Equal.equals(one, other);
}
