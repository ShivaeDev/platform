import { queueTitle } from "#client/queueTitle.ts";

// "meals.addEntry" reads "Meals, add entry": the area first, then what somebody did there.
export function operationName(name: string) {
	const cut = name.lastIndexOf(".");
	return `${queueTitle(name.slice(0, cut))}, ${queueTitle(name.slice(cut + 1)).toLowerCase()}`;
}
