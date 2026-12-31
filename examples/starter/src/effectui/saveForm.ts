// What platform would own next to `useCreate` and `useEditor`: one headless form for a contract's command.
import { type Effect, Equal, Option, Schema } from "effect";
import { Command, UiSchema, Validation } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import { refused, rulesOf, sends, settled, wordsOf } from "#effectui/platform.ts";

type Values<N extends string> = Readonly<Record<N, string>>;

export function saveForm<const N extends string, TInput, A, E, R, TFixed = null>(
	name: string,
	command: { readonly run: (input: TInput) => Effect.Effect<A, E, R> },
	options: {
		readonly fields: Readonly<Record<N, Schema.Codec<unknown, string>>>;
		readonly input: (values: Values<N>, fixed: TFixed) => TInput;
		readonly startsOver?: boolean;
	},
) {
	const Saved = Schema.Any as unknown as Schema.Codec<A>;
	const Values = Schema.Record(Schema.String, Schema.String);
	const form = Validation.make(
		Object.fromEntries(Object.entries(options.fields).map(([field, schema]) => [field, rulesOf(schema as never)])) as Record<
			string,
			ReturnType<typeof rulesOf>
		>,
	);
	const Message = UiSchema.TaggedEnum({
		Changed: { field: Schema.String, value: Schema.String },
		ReceivedValues: { previous: Values },
		Refused: { message: Schema.String },
		Saved: { value: Saved },
		Submitted: {},
	});
	const Events = UiSchema.TaggedEnum({ Saved: { value: Saved } });
	class Save extends Command.Service<Save>()(`${name}/Save`, {
		args: { fixed: Schema.Any as unknown as Schema.Codec<TFixed>, values: Values },
		success: Message,
	}) {
		static readonly layer = this.toLayer(
			sends(
				{
					run: ({ fixed, values }: { readonly fixed: TFixed; readonly values: Values<string> }) =>
						command.run(options.input(values as Values<N>, fixed)),
				},
				{ onFailure: (error) => Message.Refused({ message: wordsOf(error) }), onSuccess: (value) => Message.Saved({ value }) },
			),
		);
	}
	const SaveForm = Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({ form: form.State, refused: Schema.NullOr(Schema.String), saved: Schema.NullOr(Saved), sent: Schema.NullOr(Values) }),
		name,
		props: Schema.Struct({ fixed: Schema.Any as unknown as Schema.Codec<TFixed>, values: Values }),
	}).make({
		init: ($) => ({ form: form.init($.props.values), refused: null, saved: null, sent: null }),
		onPropsChange: ({ values }, previous) =>
			Equal.equals(values, previous.values) ? undefined : Message.ReceivedValues({ previous: previous.values }),
		update: {
			Changed: ($, { field, value }) => $.evolve({ form: form.change(field, value) }),
			// A newer row replaces what was not typed over.
			ReceivedValues: ($, { previous }) => {
				const typed = $.model.form.values;
				const next = Object.fromEntries(
					Object.entries($.props.values).map(([field, value]) => [field, typed[field] === previous[field] ? value : (typed[field] ?? value)]),
				);
				return $.evolve({ form: () => form.init(next) });
			},
			Refused: ($, { message }) => $.evolve({ refused: message, sent: null }).send(ToastProvider, refused(message)),
			Saved: ($, { value }) => {
				const typed = $.model.form.values;
				const next = $.evolve({ saved: (() => value) as never, sent: null }).emit(Events.Saved({ value }));
				if (options.startsOver !== true) {
					return next;
				}
				const left = Object.fromEntries(
					Object.entries(typed).map(([field, text]) => [field, text === $.model.sent?.[field] ? ($.props.values[field] ?? "") : text]),
				);
				return next.evolve({ form: () => form.init(left) });
			},
			Submitted: ($) => {
				if ($.model.sent !== null) {
					return $.model;
				}
				const checked = form.submit($.model.form);
				const next =
					$.model.refused === null
						? $.evolve({ form: () => checked })
						: $.evolve({ form: () => checked, refused: null }).send(ToastProvider, settled($.model.refused));
				return Option.match(form.validate(checked).value, {
					onNone: () => next,
					onSome: (values) => next.evolve({ sent: values }).run(Save.make({ fixed: $.props.fixed, values })),
				});
			},
		},
		parts: (p, model) => {
			const { fields } = form.validate(model.form);
			return {
				dirty: Object.entries(p.props.values).some(([field, value]) => model.form.values[field] !== value),
				error: (field: N) => {
					const state = fields[field];
					return state?._tag === "Invalid" ? state.errors[0] : undefined;
				},
				input: p.part("input", (b, field: N) =>
					b
						.attrs({ "aria-invalid": `${fields[field]?._tag === "Invalid"}`, id: p.id(field), name: field })
						.value(model.form.values[field] ?? "")
						.on("input", ({ value }) => Message.Changed({ field, value })),
				),
				label: p.part("label", (b, field: N) => b.attr("for", p.id(field))),
				root: p.part("form", (b) => b.attr("novalidate", "").on("submit", Message.Submitted())),
				saved: model.saved,
				saving: model.sent !== null,
			};
		},
	});
	return { Form: SaveForm, layer: Save.layer, Message, Save };
}
