import type { Html } from "effect/ui/html";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { isClosed, type Petal } from "#client/scenes/flower/petals.ts";

const ROTATIONS_IN_DEGREES = [0, 60, 120, 180, 240, 300];
const OUTLINE_OF_WHITE_PETAL = "#c9bfae";

function petalPath<M>(h: Html.H<M>, { colour, points }: Petal) {
	const petalColour = CHALK_COLOURS[colour];
	const outlineColour = colour === "white" ? OUTLINE_OF_WHITE_PETAL : CHALK_COLOURS.white;
	const isFilled = isClosed(points);
	return h.path.attrs({
		d: `M${points.map((point) => point.join(" ")).join("L")}`,
		fill: isFilled ? petalColour : "none",
		pathLength: "1",
		stroke: isFilled ? outlineColour : petalColour,
	});
}

// A visitor draws one part of a flower, and this repeats it six times around the centre, as SVG. A closed stroke becomes a filled petal and an open
// one stays a line. Every path has the length 1, so that flower.css can draw it from start to end whatever its real length is.
export function repeatedPetals<M>(h: Html.H<M>, petals: readonly Petal[]) {
	return ROTATIONS_IN_DEGREES.map((degrees) =>
		h.g
			.key(`${degrees}`)
			.attr("transform", `rotate(${degrees})`)
			.children(petals.map((petal, index) => h.g.key(`${index}`).children(h.lazy(petalPath, petal)))),
	);
}

// A finished flower with its centre, for the places that show a whole one much smaller.
export function smallFlower<M>(h: Html.H<M>, petals: readonly Petal[]) {
	return h.g.class("flower-petals", "chalk-grain").children(repeatedPetals(h, petals), h.circle.class("flower-centre").attr("r", "170"));
}
