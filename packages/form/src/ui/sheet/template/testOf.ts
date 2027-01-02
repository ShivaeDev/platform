import { kindOf } from "#ui/sheet/cells/kindOf.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";

// Excel counts days from 1900, and a smaller number in a column of days was meant as something else.
const FIRST_YEAR = 366;

export type Test = (cell: string) => string;

// What Excel can ask of a cell, where there is anything beside the words that a column takes.
export function testOf({ plan }: Column): Test | undefined {
	switch (kindOf(plan)) {
		case "day":
		case "moment":
			return (cell) => `VALUE(${cell})>${FIRST_YEAR}`;
		case "time":
			return (cell) => `VALUE(${cell})<1`;
		case "number": {
			const unit = "unit" in plan ? plan.unit : undefined;
			return plan.kind === "list" ? undefined : (cell) => `ISNUMBER(VALUE(${unit === undefined ? cell : `SUBSTITUTE(${cell},"${unit}","")`}))`;
		}
		default:
			return undefined;
	}
}
