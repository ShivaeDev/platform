import { type DateTime, type Duration, Result } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Amount, Place } from "#amount.ts";
import { ChartBehavior } from "#ChartBehavior.ts";
import { ChartFault } from "#ChartFault.ts";
import type { ChartOptions, Content } from "#ChartOptions.ts";
import { drawChart } from "#drawChart.ts";
import { keyOf } from "#keyOf.ts";
import type { Mark, Marks } from "#Marks.ts";
import { readChart } from "#readChart.ts";

type Placed<M> = ReturnType<Html.H<M>["div"]["attr"]>;
type Nothing = false | null | undefined;

const NOTHING = { identities: [], kept: null, names: [], rows: [], stops: [] };
const LONG = 16;

export function Chart<
	M,
	Row,
	A extends Amount,
	const T extends Content<M> = never,
	const Zero extends boolean = true,
	At extends Date | DateTime.DateTime | Duration.Duration | number = never,
	const Sideways extends boolean = false,
	Says extends string = never,
>(
	h: Html.H<M>,
	given: readonly Row[],
	options: ChartOptions<M, NoInfer<Row>, T, Zero, At, Sideways, Says>,
	marksOf: (draw: Marks<NoInfer<Row>, NoInfer<Zero>, NoInfer<At>, NoInfer<Sideways>, NoInfer<Says>>) => readonly (Mark<NoInfer<Row>, A> | Nothing)[],
): View.WithRequirements<Placed<M>, View.Requirements<T>>;
export function Chart<M>(
	h: Html.H<M>,
	given: readonly object[],
	options: ChartOptions<M, object, Content<M>, boolean, Place, boolean, string>,
	marksOf: (draw: never) => readonly unknown[],
) {
	const { details, href, label, onPick, sideways = false, zero = true } = options;
	const key = options.key ?? keyOf(label, given.length);
	// Read in here and opened below, so that a function that fails takes this chart alone and not the page around it.
	const read = Result.try(() => readChart(given, options, marksOf));
	const { identities, kept, names, rows, stops } = Result.getOrElse(read, () => NOTHING);
	const long = sideways && names.some((name) => name.length > LONG);
	const drawn = Result.map(read, (chart) => drawChart(h, chart, { details, href, label, long, sideways, zero }));
	function failed(error: unknown) {
		return ChartFault(h, { fallback: () => h.p.attr("role", "alert").children("This chart can't be shown."), key, props: { error } });
	}
	const behavior = ChartBehavior(h, {
		key,
		onEmit: {
			Picked: ({ index }) => {
				const row = rows[index];
				return row === undefined ? undefined : onPick?.(row);
			},
		},
		props: { kept, rows: identities, sideways, stops },
		view: ({ root, ...parts }) => {
			const inside = Result.flatMap(drawn, (draw) => Result.try(() => draw(parts)));
			return root(h.div.class("chart-frame")).children(Result.getOrElse(inside, failed));
		},
	});
	// The box has the key too, or a part of the page that comes in before it makes this a new chart.
	return h.div
		.key(key)
		.class("chart", sideways && "chart-sideways", long && "chart-long")
		.style({ "--rows": `${Math.max(rows.length, 1)}` })
		.children(behavior);
}
