import type { Html } from "effect/ui/html";

// One path of a drawing. `moves` names the part of the creature that it moves with.
export interface Shape {
	readonly d: string;
	readonly fill?: string;
	readonly moves?: "eyes" | "spins";
	readonly opacity?: string;
	readonly stroke?: string;
	readonly transform?: string;
	readonly width?: number;
}

export function round(x: number, y: number, far: number, high = far) {
	return `M${x - far} ${y}a${far} ${high} 0 1 0 ${2 * far} 0a${far} ${high} 0 1 0 ${-2 * far} 0Z`;
}

export function bar(x: number, y: number, wide: number, high: number, corner: number) {
	const turn = `a${corner} ${corner} 0 0 1`;
	const [across, down] = [wide - 2 * corner, high - 2 * corner];
	return `M${x + corner} ${y}h${across}${turn} ${corner} ${corner}v${down}${turn} ${-corner} ${corner}h${-across}${turn} ${-corner} ${-corner}v${-down}${turn} ${corner} ${-corner}Z`;
}

export function filled(d: string, fill: string, opacity = "1"): Shape {
	return { d, fill, opacity };
}

export function stroked(d: string, stroke: string, width: number, fill = "none"): Shape {
	return { d, fill, stroke, width };
}

export function shapesOf<M>(h: Html.H<M>, shapes: readonly Shape[]) {
	return shapes.map(({ moves, width, ...drawn }) =>
		h.path
			.class(moves)
			.attrs({ ...drawn, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-width": width === undefined ? undefined : `${width}` }),
	);
}
