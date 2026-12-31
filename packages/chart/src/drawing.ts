import type { Html } from "effect/ui/html";
import type { Reached } from "#lineRuns.ts";
import type { ReadMark } from "#readMarks.ts";
import type { ValueScale } from "#valueScale.ts";

export interface DrawnLine {
	readonly mark: ReadMark;
	readonly runs: readonly (readonly Reached[])[];
}
export interface Drawn {
	readonly bars: boolean;
	readonly scale: ValueScale;
	readonly stops: readonly number[];
}

export function drawing<M>(h: Html.H<M>, key: string) {
	return h.svg.key(key).class("chart-drawing").attrs({ "aria-hidden": "true", preserveAspectRatio: "none", viewBox: "0 0 1000 1000" });
}

export function pointOf({ scale, stops }: Drawn, end: "from" | "to") {
	return (reached: Reached) => ({ x: stops[reached.row] ?? 0, y: scale.at(reached[end]) });
}
