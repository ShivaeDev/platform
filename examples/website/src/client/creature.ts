import type { Html } from "effect/ui/html";
import type { Look } from "#modules/chalk/shapes.ts";

export const INK = { blue: "#9fcdf0", green: "#aee0ac", pink: "#f3a6b8", yellow: "#f2dc86" };
export const JANITOR = { colour: "grey", hat: "cap", name: "The janitor" } as const;

type Dressed = Pick<typeof Look.Type, "colour" | "hat" | "name"> | typeof JANITOR;
type Holding = "chalk" | "nothing" | "wiper";

function hat<M>(h: Html.H<M>, kind: Dressed["hat"]) {
	const { circle, g, path } = h;
	return {
		cap: () => path.attrs({ d: "M22 17a12 10 0 0 1 24 0l8 2H22z", fill: "#5f7f96" }),
		leaf: () => path.attrs({ d: "M34 16C30 4 42 0 50 3 48 12 42 16 34 16Z", fill: "#7fc07c" }),
		none: () => null,
		party: () => g(path.attrs({ d: "M25 17 34 0 42 16Z", fill: "#e6a653" }), circle.attrs({ cx: "34", cy: "0", fill: "#fff", r: "3" })),
		top: () => g(path.attrs({ d: "M24 16h20v-3h-4V2H28v11h-4z", fill: "#14191c" }), path.attrs({ d: "M28 9h12v3H28z", fill: "#e88d7c" })),
	}[kind]();
}

function hand<M>(h: Html.H<M>, holding: Holding) {
	const { g, path, rect } = h;
	return {
		chalk: () => path.attrs({ d: "M12 49 1 59", stroke: "#fffdf2", "stroke-linecap": "round", "stroke-width": "6" }),
		nothing: () => null,
		wiper: () =>
			g
				.attr("transform", "rotate(-14 8 54)")
				.children(
					rect.attrs({ fill: "#a27e54", height: "8", rx: "2", width: "28", x: "-10", y: "47" }),
					rect.attrs({ fill: "#e4e1d6", height: "6", rx: "2", width: "28", x: "-10", y: "55" }),
				),
	}[holding]();
}

function face<M>(h: Html.H<M>, asleep: boolean) {
	const { circle, g, path } = h;
	const line = { fill: "none", stroke: "#1b2225", "stroke-linecap": "round", "stroke-width": "2" } as const;
	if (asleep) {
		return g(path.attrs({ d: "M20 32q5 4 10 0M32 32q5 4 10 0", ...line }), path.attrs({ d: "M29 42h4", ...line }));
	}
	return g(
		[25, 37].map((cx) =>
			g(circle.attrs({ cx: `${cx}`, cy: "31", fill: "#fff", r: "5" }), circle.attrs({ cx: `${cx - 1.5}`, cy: "32", fill: "#1b2225", r: "2.4" })),
		),
		path.attrs({ d: "M27 41q4 4 8 0", ...line }),
	);
}

export function creature<M>(h: Html.H<M>, { colour, hat: worn }: Dressed, holding: Holding, asleep = false) {
	const ink = colour === "grey" ? "#aeb8bd" : INK[colour];
	const { g, path } = h;
	return h.svg
		.class("creature", asleep && "asleep")
		.attrs({ "aria-hidden": "true", viewBox: "-12 -6 80 72" })
		.children(
			g
				.class("wing")
				.children(
					path.attrs({ d: "M40 32C46 8 66 8 63 24 61 34 48 36 40 32Z", fill: "#e9f3f2", opacity: ".75" }),
					path.attrs({ d: "M40 34C52 34 62 42 55 49 49 53 42 44 40 34Z", fill: "#e9f3f2", opacity: ".55" }),
				),
			path.attrs({ d: "M16 34C16 20 25 14 34 14S50 22 49 35 42 54 32 54 16 47 16 34Z", fill: ink }),
			path.attrs({ d: "M20 45 12 50M27 54v6M38 53v6", stroke: ink, "stroke-linecap": "round", "stroke-width": "4" }),
			face(h, asleep),
			hat(h, worn),
			hand(h, holding),
		);
}
