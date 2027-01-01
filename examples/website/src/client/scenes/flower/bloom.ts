import type { Html } from "effect/ui/html";
import { INK } from "#client/ink.ts";
import { isClosed, type Petal } from "#client/scenes/flower/petals.ts";

const TURNS = [0, 60, 120, 180, 240, 300];

function stroke<M>(h: Html.H<M>, { colour, points }: Petal) {
	const ink = INK[colour];
	const outline = colour === "white" ? "#c9bfae" : INK.white;
	const isFull = isClosed(points);
	return h.path.attrs({
		d: `M${points.map((point) => point.join(" ")).join("L")}`,
		fill: isFull ? ink : "none",
		pathLength: "1",
		stroke: isFull ? outline : ink,
	});
}

// Everything somebody draws, six times around the middle.
export function bloom<M>(h: Html.H<M>, petals: readonly Petal[]) {
	return TURNS.map((turn) =>
		h.g
			.key(`${turn}`)
			.attr("transform", `rotate(${turn})`)
			.children(petals.map((petal, index) => h.g.key(`${index}`).children(h.lazy(stroke, petal)))),
	);
}
