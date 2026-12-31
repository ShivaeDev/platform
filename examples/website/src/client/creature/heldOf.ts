import { bar, filled, round, type Shape, stroked } from "#client/creature/shapesOf.ts";
import type { Tool } from "#client/tools/toolbox.ts";

const DARK = "#1b2225";
const INK = "var(--ink, #fffdf2)";
const TILTED = "rotate(-14 8 54)";

const HELD: Record<Tool, readonly Shape[]> = {
	chalk: [stroked("M12 49 1 59", INK, 6)],
	drop: [filled("M4 44C9 51 11.5 53 11.5 57a7.5 7.5 0 0 1-15 0C-3.5 53-1 51 4 44Z", "#9fd4e8"), stroked("M0 57q.4 3.6 3.5 4", "#fff", 1.9)],
	pencil: [
		stroked("M16 43 5.5 54.5", "#e6a653", 5),
		stroked("M18 41l-2.5 2.5", "#e88d7c", 5),
		filled("M5.5 58.2-.5 60.5 1.6 54.7Z", "#f3e3c6"),
		stroked("M1.5 59.7-.5 60.5.2 58.4Z", INK, 1, INK),
	],
	side: [{ ...filled(bar(-7, 49, 23, 8.5, 3.5), INK), transform: "rotate(-14 5 53)" }],
	smudge: [stroked("M12 50 3 57", "#b98a5a", 3.5), filled("M6 53.5-2.5 57.5Q-6 61-7.5 64.5-2 65 1.5 62.5L7.5 56Z", "#9fcdf0")],
	spray: [
		filled(bar(1, 45, 12, 17, 3), INK),
		filled("M1 51h12v4H1z", DARK, ".35"),
		filled("M2.5 45q0-4 4.5-4t4.5 4z", "#8ea5a5"),
		filled(bar(4.5, 37.5, 5, 4, 1), "#e4e1d6"),
		filled(
			[
				[-1, 38],
				[-5, 35],
				[-5, 40],
				[-9.5, 37.5],
				[-9, 43],
			]
				.map(([x = 0, y = 0]) => round(x, y, 1.5))
				.join(""),
			INK,
		),
	],
	stars: [stroked("M15 45 3 53", "#f4e9d8", 2.6), filled("M-1 47q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8Z", INK)],
	wiper: [
		{ ...filled(bar(-10, 47, 28, 8, 2), "#a27e54"), transform: TILTED },
		{ ...filled(bar(-10, 55, 28, 6, 2), "#e4e1d6"), transform: TILTED },
	],
};

export function heldOf(tool: Tool) {
	return HELD[tool];
}

// Where on the creature's picture the tool touches the board.
export const TIPS: Record<Tool, readonly [number, number]> = {
	chalk: [13, 65],
	drop: [16, 63],
	pencil: [11.5, 66.5],
	side: [17, 59],
	smudge: [5, 70],
	spray: [4, 45],
	stars: [11, 61],
	wiper: [16, 61],
};
