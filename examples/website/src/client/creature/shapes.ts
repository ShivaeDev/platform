import type { Html } from "effect/ui/html";

export const DARK_COLOUR = "#1b2225";

// One SVG path of a drawing. A class name lets creature.css move it: the eyes blink and the propeller of a hat spins.
export interface Shape {
	readonly className?: "creature-eyes" | "creature-propeller";
	readonly d: string;
	readonly fill?: string;
	readonly opacity?: string;
	readonly stroke?: string;
	readonly strokeWidth?: number;
	readonly transform?: string;
}

export function ellipsePath(centreX: number, centreY: number, radiusX: number, radiusY = radiusX) {
	const arc = `a${radiusX} ${radiusY} 0 1 0`;
	return `M${centreX - radiusX} ${centreY}${arc} ${2 * radiusX} 0${arc} ${-2 * radiusX} 0Z`;
}

export function roundedRectPath(left: number, top: number, width: number, height: number, radius: number) {
	const cornerArc = `a${radius} ${radius} 0 0 1`;
	const straightWidth = width - 2 * radius;
	const straightHeight = height - 2 * radius;
	return [
		`M${left + radius} ${top}`,
		`h${straightWidth}${cornerArc} ${radius} ${radius}`,
		`v${straightHeight}${cornerArc} ${-radius} ${radius}`,
		`h${-straightWidth}${cornerArc} ${-radius} ${-radius}`,
		`v${-straightHeight}${cornerArc} ${radius} ${-radius}Z`,
	].join("");
}

export function filledShape(d: string, fill: string, opacity = "1"): Shape {
	return { d, fill, opacity };
}

export function outlinedShape(d: string, stroke: string, strokeWidth: number, fill = "none"): Shape {
	return { d, fill, stroke, strokeWidth };
}

export function renderShapes<M>(h: Html.H<M>, shapes: readonly Shape[]) {
	return shapes.map(({ className, strokeWidth, ...attributes }) =>
		h.path.class(className).attrs({
			...attributes,
			"stroke-linecap": "round",
			"stroke-linejoin": "round",
			"stroke-width": strokeWidth === undefined ? undefined : `${strokeWidth}`,
		}),
	);
}
