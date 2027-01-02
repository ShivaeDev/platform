import type { Typed } from "#ui/sheet/cells/Typed.ts";
import type { Words } from "#ui/sheet/columnsOf.ts";

export const YES = new Set(["1", "j", "ja", "oui", "true", "wahr", "x", "y", "yes", "✓", "✔"]);
export const NO = new Set(["", "0", "-", "false", "falsch", "n", "nein", "no", "non"]);

// The app's own words go first: a list may say "x" where somebody has left.
export function readFlag(shown: string, words: Words): Typed {
	const text = shown.toLowerCase();
	const own = [true, false].find((each) => words?.get(each)?.toLowerCase() === text);
	if (own !== undefined || YES.has(text)) {
		return { typed: own ?? true };
	}
	return NO.has(text) ? { typed: false } : { wrong: `Write ${words?.get(true) ?? "yes"} or ${words?.get(false) ?? "no"}` };
}
