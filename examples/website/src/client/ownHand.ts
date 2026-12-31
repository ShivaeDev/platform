import type { hand } from "#client/hands.ts";
import type { Pen } from "#client/pen.ts";
import type { Tool } from "#client/tools.ts";
import type { Pass } from "#client/wiping.ts";
import type { PARTS } from "#modules/chalk/shapes.ts";

type Own = Omit<Parameters<typeof hand>[1], "at" | "who"> & { readonly says?: string };

interface At {
	readonly isDry: boolean;
	readonly part: (typeof PARTS)[number];
	readonly passes: readonly Pass[];
	readonly tool: typeof Tool.Type;
}

// This window's own creature, right at the chalk or the wiper. With an empty bucket it comes with empty hands to where somebody presses.
export function ownHand({ dry, isWarm, lines }: typeof Pen.Type, { isDry, part, passes, tool }: At): Own | undefined {
	if (isDry && dry !== null) {
		return { holding: "nothing", key: "dry", part, points: [dry], rests: false, says: "Out of chalk for a moment" };
	}
	const line = lines.at(-1);
	if (tool === "chalk" && line !== undefined && (line.down || isWarm)) {
		const { colour, down, key, points, top, x } = line;
		const [toX, toY] = points.at(-1) ?? [0, 0];
		return { colour, holding: "chalk", key, part, points: [[x + toX, top + toY]], rests: !down };
	}
	const pass = passes.at(-1);
	if (tool === "wiper" && pass?.part === part) {
		return { holding: "wiper", key: `wiper ${pass.open}`, part, points: pass.points.slice(-1), rests: !pass.open };
	}
	return undefined;
}
