import { Heard } from "#finding/Heard.ts";
import type { Item } from "#finding/offered.ts";
import { saidOf } from "#finding/saidOf.ts";

interface Picks {
	readonly reason: string;
	readonly value: string | readonly string[] | null;
}

interface Now {
	// Backspace is held, which erases what was typed and is not meant for the chips before it.
	readonly erases: boolean;
	readonly known: readonly Item[];
	readonly several: boolean;
	readonly values: readonly string[];
}

// Effect takes the choice along when somebody presses Escape or erases the last letter, and nobody meant that.
export function heardPick({ reason, value }: Picks, { erases, known, several, values }: Now): Heard {
	if (reason === "input-clear") {
		return Heard.Cleared();
	}
	if (reason === "escape-key") {
		return Heard.Escaped();
	}
	if (value === null || (reason === "none" && erases)) {
		return Heard.Ignored();
	}
	const picked = [value].flat();
	return Heard.Picked({ said: several && reason === "item-press" ? saidOf(known, values, picked) : "", values: picked });
}
