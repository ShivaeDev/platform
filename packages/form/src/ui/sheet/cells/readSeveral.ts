import type { ListPlan, PickPlan } from "#ui/schema/Plan.ts";
import { pick } from "#ui/sheet/cells/pick.ts";
import { readText } from "#ui/sheet/cells/readText.ts";
import { type Typed, typedOr } from "#ui/sheet/cells/Typed.ts";
import type { Words } from "#ui/sheet/columnsOf.ts";
import type { Writing } from "#ui/sheet/written/Writing.ts";

// A bank writes "nuts, milk", a person puts each on a line of its own. A comma parts only what nothing stronger does.
function partsOf(text: string) {
	const sign = ["\n", ";"].find((each) => text.includes(each)) ?? ",";
	return text
		.split(sign)
		.map((part) => part.trim())
		.filter((part) => part !== "");
}

export function readSeveral(plan: ListPlan | PickPlan, shown: string, words: Words, writing: Writing): Typed {
	function says(all: string) {
		return `Write one or more of ${all}, with commas between${"value" in plan.read([]) ? ", or leave it empty" : ""}`;
	}
	const none = new Set(["-", words?.get(null)?.toLowerCase()]);
	const items = partsOf(shown)
		.filter((part) => !none.has(part.toLowerCase()))
		.map((part) => {
			if (plan.kind !== "list") {
				return pick(part, plan.choices, words, says);
			}
			return words === undefined ? typedOr(readText(plan.item, part, writing)) : pick(part, [], words, says);
		});
	return items.find((item) => "wrong" in item) ?? { typed: items.flatMap((item) => ("typed" in item ? [item.typed] : [])) };
}
