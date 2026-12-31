import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const SECONDS = 24;
const Message = UiSchema.TaggedEnum({ Passed: {} });

// Every answer of the server says how many statements PostgreSQL has had. Once a second this takes what came since, and rests once nothing comes.
export const QueryRate = Html.component({
	message: Message,
	model: Schema.Struct({ counted: Schema.Number, seconds: Schema.Array(Schema.Number) }),
	name: "QueryRate",
	props: Schema.Struct({ statements: Schema.Number }),
}).make({
	init: () => ({ counted: 0, seconds: Array.from({ length: SECONDS }, () => 0) }),
	subscriptions: ({ model, props }) => [
		(props.statements > model.counted || model.seconds.some((queries) => queries > 0))
			&& Subscription.make("second", Stream.tick("1 second").pipe(Stream.drop(1), Stream.as(Message.Passed()))),
	],
	update: {
		Passed: ($) => {
			const { counted, seconds } = $.model;
			const { statements } = $.props;
			return { counted: statements, seconds: [...seconds.slice(1), counted === 0 ? 0 : statements - counted] };
		},
	},
	view: (h, { seconds }) => {
		const most = Math.max(20, ...seconds);
		return h.dd.children(
			`${seconds.at(-1) ?? 0}`,
			h.span
				.class("rate")
				.attr("aria-hidden", "true")
				.children(seconds.map((queries, index) => h.i.key(`${index}`).style({ blockSize: `${(100 * queries) / most}%` }))),
		);
	},
});
