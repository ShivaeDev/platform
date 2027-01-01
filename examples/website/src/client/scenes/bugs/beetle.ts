import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { type Bug, isOnFlower, type Sign } from "#client/scenes/bugs/Garden.ts";
import { paper } from "#client/scenes/paper.ts";

const SIGN_LETTER_WIDTH = 7.7;
const SIGN_LINE_HEIGHT = 15.5;

export function beetle<M>(h: Html.H<M>) {
	return [art(h, "bug-legs").class("bug-legs"), art(h, "bug-legs-back").class("bug-legs", "bug-back-legs"), art(h, "bug")];
}

function bugSign<M>(h: Html.H<M>, { problemLines }: Sign) {
	const width = Math.max(...problemLines.map(({ length }) => length)) * SIGN_LETTER_WIDTH + 18;
	return h.g.class("bug-sign").children(
		h.path.class("bug-sign-pole").attr("d", "M0 -24V-44"),
		paper(h, { height: 39, rotationDegrees: -2, width, x: -width / 2, y: -82 }),
		problemLines.map((line, index) =>
			h.svgText
				.key(line)
				.attrs({ y: `${-66 + index * SIGN_LINE_HEIGHT}` })
				.children(line),
		),
	);
}

function beetleWithSign<M>(h: Html.H<M>, sign: Sign | null, hidesSign: boolean) {
	return h.g.class(hidesSign && "is-sign-hidden").children(sign !== null && bugSign(h, sign), beetle(h));
}

// One bug at its place in the scene. It may carry a sign that says what is wrong with the code, and the sign fades away once the bug is on the
// flower. Only the position changes in every frame, so the drawing itself is lazy.
export function beetleInGarden<M>(h: Html.H<M>, bug: Bug, time: number) {
	const { activity, angle, key, sign, x, y } = bug;
	const shake = activity === "eating" ? Math.sin(time * 17 + key) * 2.2 : 0;
	return h.g
		.key(`${key}`)
		.attr("transform", `translate(${x} ${y + shake}) rotate(${angle + shake}) scale(.92)`)
		.children(h.lazy(beetleWithSign, sign, isOnFlower(bug)));
}
