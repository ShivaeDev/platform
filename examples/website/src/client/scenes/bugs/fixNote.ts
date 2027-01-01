import type { Html } from "effect/ui/html";
import { AGENT_AT, type SIGNS, TRAP_AT } from "#client/scenes/bugs/plot.ts";
import { paper } from "#client/scenes/paper.ts";

const TOP = 26;

// What was on the sign, struck through, and what Quality tells the agent.
export function fixNote<M>(h: Html.H<M>, { fix, says }: (typeof SIGNS)[number]) {
	const was = says.join(" ");
	const width = Math.max(was.length * 6.7, fix.length * 12.4) + 24;
	const middle = Math.min(AGENT_AT + width / 2 - 34, TRAP_AT);
	const tip = middle + width * 0.3;
	return h.g
		.class("fix")
		.style({ transformOrigin: `${tip + 30}px ${TOP + 80}px` })
		.children(
			h.path.attrs({ d: `M${tip - 14} ${TOP + 50}L${tip + 22} ${TOP + 72} ${tip + 10} ${TOP + 50}Z`, fill: "#efe5cb" }),
			paper(h, { height: 54, turn: -1.2, width, x: middle - width / 2, y: TOP }),
			h.svgText
				.class("was")
				.attrs({ x: `${middle}`, y: `${TOP + 18}` })
				.children(was),
			h.svgText
				.class("answer")
				.attrs({ x: `${middle}`, y: `${TOP + 42}` })
				.children(fix),
		);
}
