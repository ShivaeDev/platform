import { queueTitle } from "#client/queueTitle.ts";

// "meals.addEntry" is the feature "Meals" and what somebody does there, "Add entry".
export function operationName(name: string) {
	const cut = name.lastIndexOf(".");
	return { action: queueTitle(name.slice(cut + 1)), feature: queueTitle(name.slice(0, Math.max(cut, 0))) };
}
