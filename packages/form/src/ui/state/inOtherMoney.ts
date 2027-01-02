import type { Values } from "#ui/schema/Plan.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

// Only the view says which currency an amount is in, so the schema alone would take $12 for twelve euros.
export function inOtherMoney({ moneys }: Drawn, drafts: Values): Readonly<Record<string, string>> {
	return Object.fromEntries(
		[...moneys].flatMap(([path, { isForeign, unit }]) => {
			const draft = drafts[path];
			const boxes = Array.isArray(draft) ? itemsIn(draft).map((text, at) => [`${path}.${at}`, text] as const) : [[path, draft] as const];
			return boxes.filter(([, text]) => isForeign(String(text ?? ""))).map(([at]) => [at, `Enter the amount in ${unit}`]);
		}),
	);
}
