import type { Html } from "effect/ui/html";
import { ListNavigation } from "effect/ui/kit";
import { Hears } from "#suggesting/Hears.ts";

export function heardKey({ alt, composing, ctrl, key, meta, shift }: Html.KeyPayload, at: number, last: number) {
	if (composing || alt || ctrl || meta || shift) {
		return undefined;
	}
	switch (key) {
		case "ArrowDown":
			return Hears.Highlighted({ at: ListNavigation.step(at, last, 1) });
		case "ArrowUp":
			return Hears.Highlighted({ at: ListNavigation.step(at, last, -1) });
		case "Enter":
		case "Tab":
			return Hears.Took({ at });
		case "Escape":
			return Hears.Closed();
		default:
			return undefined;
	}
}
