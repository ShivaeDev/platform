import { Button } from "@shivaedev/kit/Button.ts";
import type { Own } from "#ui/types/ownControl.ts";

// One picker of an app's own, for a colour that a label must have and a calendar may have.
export function colourPicker({ h, set, value }: Own<"blue" | "red" | null>) {
	return h.div.children(
		Button(h, value === "red" ? "Red, chosen" : "Red").on("click", set("red")),
		Button(h, value === "blue" ? "Blue, chosen" : "Blue").on("click", set("blue")),
		Button(h, "No colour").on("click", set(null)),
	);
}
