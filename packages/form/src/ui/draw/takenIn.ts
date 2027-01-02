import type { Drawing } from "#ui/draw/Drawing.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import { takenAmong } from "#ui/schema/takenAmong.ts";

// Which of the choices another row of the list has already, where the schema says that no two rows may have the same.
export function takenIn({ drawn, list }: Drawing, path: string, offered: Offered): ReadonlySet<unknown> {
	if (list?.marked === undefined) {
		return new Set();
	}
	const { at, marked, own, path: home } = list;
	const names = path.slice(at.length + 1).split(".");
	const { isFull, taken } = takenAmong(
		marked,
		{ names, own },
		offered.map(([value]) => value),
	);
	if (isFull) {
		drawn.full.add(home);
	}
	return taken;
}
