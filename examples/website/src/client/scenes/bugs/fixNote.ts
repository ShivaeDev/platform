import type { Html } from "effect/ui/html";
import { AGENT_X, type BUG_SIGNS, TRAP_X } from "#client/scenes/bugs/Garden.ts";
import { paper } from "#client/scenes/paper.ts";

const NOTE_TOP = 26;
const PROBLEM_LETTER_WIDTH = 6.7;
const ADVICE_LETTER_WIDTH = 12.4;

// A speech bubble in which the flytrap plant tells the agent how to repair the bug it has just eaten. The problem that was on the bug's sign is
// struck through, with the advice below it.
export function fixNote<M>(h: Html.H<M>, { advice, problemLines }: (typeof BUG_SIGNS)[number]) {
	const problem = problemLines.join(" ");
	const width = Math.max(problem.length * PROBLEM_LETTER_WIDTH, advice.length * ADVICE_LETTER_WIDTH) + 24;
	const centreX = Math.min(AGENT_X + width / 2 - 34, TRAP_X);
	const tailX = centreX + width * 0.3;
	return h.g
		.class("fix-note")
		.style({ transformOrigin: `${tailX + 30}px ${NOTE_TOP + 80}px` })
		.children(
			h.path.attrs({
				d: `M${tailX - 14} ${NOTE_TOP + 50}L${tailX + 22} ${NOTE_TOP + 72} ${tailX + 10} ${NOTE_TOP + 50}Z`,
				fill: "#efe5cb",
			}),
			paper(h, { height: 54, rotationDegrees: -1.2, width, x: centreX - width / 2, y: NOTE_TOP }),
			h.svgText
				.class("fix-note-problem")
				.attrs({ x: `${centreX}`, y: `${NOTE_TOP + 18}` })
				.children(problem),
			h.svgText
				.class("fix-note-advice")
				.attrs({ x: `${centreX}`, y: `${NOTE_TOP + 42}` })
				.children(advice),
		);
}
