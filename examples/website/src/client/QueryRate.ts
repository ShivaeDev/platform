import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const SHOWN_SECONDS = 24;
const LOWEST_CHART_TOP = 20;
const Message = UiSchema.TaggedEnum({ SecondPassed: {} });

// How many queries the database answers a second, as a number and a small bar chart. `sqlStatementCount` is the total since the deploy, which comes
// with each answer of the server. The clock stops once every bar is empty, so that an idle page does no work.
export const QueryRate = Html.component({
	message: Message,
	model: Schema.Struct({ lastTotal: Schema.Number, queriesPerSecond: Schema.Array(Schema.Number) }),
	name: "QueryRate",
	props: Schema.Struct({ sqlStatementCount: Schema.Number }),
}).make({
	init: () => ({ lastTotal: 0, queriesPerSecond: Array.from({ length: SHOWN_SECONDS }, () => 0) }),
	subscriptions: ({ model, props }) => [
		(props.sqlStatementCount > model.lastTotal || model.queriesPerSecond.some((queries) => queries > 0))
			&& Subscription.make("second", Stream.tick("1 second").pipe(Stream.drop(1), Stream.as(Message.SecondPassed()))),
	],
	update: {
		SecondPassed: ($) => {
			const { lastTotal, queriesPerSecond } = $.model;
			const { sqlStatementCount } = $.props;
			const isFirstTotal = lastTotal === 0;
			return { lastTotal: sqlStatementCount, queriesPerSecond: [...queriesPerSecond.slice(1), isFirstTotal ? 0 : sqlStatementCount - lastTotal] };
		},
	},
	view: (h, { queriesPerSecond }) => {
		const chartTop = Math.max(LOWEST_CHART_TOP, ...queriesPerSecond);
		return h.dd.children(
			`${queriesPerSecond.at(-1) ?? 0}`,
			h.span
				.class("query-rate-chart")
				.attr("aria-hidden", "true")
				.children(queriesPerSecond.map((queries, index) => h.i.key(`${index}`).style({ blockSize: `${(100 * queries) / chartTop}%` }))),
		);
	},
});
