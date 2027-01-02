import type { Group, Values } from "#ui/schema/Plan.ts";
import { plansTo } from "#ui/schema/plansTo.ts";
import { isRows } from "#ui/schema/rows.ts";

// What is held is also kept on the device, so a row that the page does not show is left out.
function shown(draft: unknown): unknown {
	return isRows(draft) && draft.some(({ hidden }) => hidden) ? draft.filter(({ hidden }) => !hidden) : draft;
}

// Typing inside a case also chooses it, and typing in a row holds on to the list, so that a later answer of the server with another case or other
// rows doesn't take the text away or move it into another row.
export function casesAround(group: Group, path: string, drafts: Values): Values {
	const held = plansTo(group, path, drafts).flatMap(([at, plan]) => {
		const own = plan.kind === "cases" ? `${at}.${plan.tag}` : at;
		return at === path || own === path || (plan.kind !== "cases" && plan.kind !== "rows") ? [] : [[own, shown(drafts[own])]];
	});
	return Object.fromEntries(held);
}
