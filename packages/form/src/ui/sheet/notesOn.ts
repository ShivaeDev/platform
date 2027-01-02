import { leftOut } from "#ui/sheet/headingsOf.ts";
import type { Sheet } from "#ui/sheet/Line.ts";
import type { Told } from "#ui/sheet/Opened.ts";
import { NOT_HERE } from "#ui/sheet/places.ts";
import type { Wanted } from "#ui/sheet/readLine.ts";
import type { Found } from "#ui/sheet/readRows.ts";
import { counted, listed } from "#ui/sheet/spoken.ts";

// The column that a template adds for Excel, which nobody misses.
export const CHECK = "Check in Excel";

// What the file holds and the app does not get, or not as it stands there. Nobody would miss it until it is needed.
export function notesOn({ columns }: Wanted, { lines, unsure }: Sheet, { numbers, others, timesLeft }: Found, { head, isKnown, places }: Told) {
	const left = leftOut(lines, { head, places }).filter((name) => name !== CHECK);
	const hidden = lines.slice(head + 1).filter((line) => line.hidden).length;
	const missing = columns.filter(({ path }) => (places[path] ?? NOT_HERE) < 0);
	return [
		isKnown && "The columns are the ones that you picked last time.",
		numbers.length > 0 && `${listed(numbers)}: Excel took this for a number, so a zero in front may be gone.`,
		unsure.length > 0 && `See whether this is spelled right: ${unsure.join(", ")}. If not, save the file as “CSV UTF-8”.`,
		timesLeft.length > 0 && `${listed(timesLeft)}: only the day comes in, not the time.`,
		missing.length > 0 && `Not in this file: ${listed(missing.map(({ name }) => name))}.`,
		left.length > 0 && `Stays in the file: ${listed(left)}.`,
		others > 0 && `${counted(others)} ${others === 1 ? "holds" : "hold"} nothing in these columns.`,
		hidden > 0 && `${counted(hidden)} that the file hides ${hidden === 1 ? "comes" : "come"} in too.`,
	].filter((note) => note !== false);
}
