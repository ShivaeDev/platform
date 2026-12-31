import { nameTitle } from "#client/nameTitle.ts";

// "meals.addEntry" reads "Meals, add entry": the area first, then what somebody did there.
export function operationName(name: string) {
	const cut = name.lastIndexOf(".");
	return `${nameTitle(name.slice(0, cut))}, ${nameTitle(name.slice(cut + 1)).toLowerCase()}`;
}
