import { type Effect, Equal, Schema, SchemaParser } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import { type FieldPlan, planOf, readValue, shownValue } from "#effectui/infer/fieldKinds.ts";
import { refused, sends, settled, wordsOf } from "#effectui/platform.ts";
import { formatIssue } from "@shivaedev/form/formatIssue.ts";

export type Values = Readonly<Record<string, unknown>>;

const Record = Schema.Record(Schema.String, Schema.Unknown);
const Errors = Schema.Record(Schema.String, Schema.String);
const Message = UiSchema.TaggedEnum({
	Changed: { field: Schema.String, value: Schema.Unknown },
	ReceivedRow: { previous: Record },
	Refused: { message: Schema.String },
	Saved: { value: Schema.Unknown },
	Submitted: {},
});
const Events = UiSchema.TaggedEnum({ Saved: { value: Schema.Unknown } });

export function formCore<R>(
	name: string,
	payload: Schema.Struct<Schema.Struct.Fields>,
	run: (input: Values) => Effect.Effect<unknown, unknown, R>,
	options: { readonly given?: () => Values; readonly startsOver: boolean },
) {
	const plans = new Map(Object.entries(payload.fields).flatMap(([field, schema]) => entry(field, planOf(schema as Schema.Top))));
	const whole = Schema.toType(payload) as unknown as Schema.Codec<Values, unknown>;
	function starting(row: Values): Values {
		return Object.fromEntries(
			Object.keys(payload.fields).map((field) => {
				const plan = plans.get(field);
				return [field, plan === undefined ? row[field] : field in row ? shownValue(plan, row[field]) : plan.blank];
			}),
		);
	}
	function read(values: Values) {
		const errors: Record<string, string> = {};
		const input: Record<string, unknown> = { ...values };
		for (const [field, plan] of plans) {
			const result = SchemaParser.decodeUnknownResult(plan.codec)(readValue(plan, values[field]));
			if (result._tag === "Failure") {
				errors[field] = formatIssue(result.failure).issues[0]?.message ?? "";
			} else {
				input[field] = result.success;
			}
		}
		return { errors, input };
	}
	class Save extends Command.Service<Save>()(`${name}/Save`, { args: { input: Record }, success: Message }) {
		static readonly layer = this.toLayer(
			sends(
				{ run: ({ input }: { readonly input: Values }) => run(input) },
				{ onFailure: (error) => Message.Refused({ message: wordsOf(error) }), onSuccess: (value) => Message.Saved({ value }) },
			),
		);
	}
	const Form = Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({
			asked: Schema.Array(Schema.String),
			given: Record,
			refused: Schema.NullOr(Schema.String),
			saved: Schema.NullOr(Schema.Unknown),
			sent: Schema.NullOr(Record),
			values: Record,
			wrong: Errors,
		}),
		name,
		props: Schema.Struct({ row: Record }),
	}).make({
		init: ($) => ({ asked: [], given: options.given?.() ?? {}, refused: null, saved: null, sent: null, values: starting($.props.row), wrong: {} }),
		onPropsChange: ({ row }, previous) => (Equal.equals(row, previous.row) ? undefined : Message.ReceivedRow({ previous: previous.row })),
		update: {
			Changed: ($, { field, value }) =>
				$.evolve({
					asked: (asked) => [...asked.filter((name) => name !== field), field],
					values: (values) => ({ ...values, [field]: value }),
					wrong: {},
				}),
			// A newer row replaces what was not typed over.
			ReceivedRow: ($, { previous }) => {
				const before = starting(previous);
				const next = starting($.props.row);
				return $.evolve({ values: (typed) => mapped(next, (field, value) => (Equal.equals(typed[field], before[field]) ? value : typed[field])) });
			},
			Refused: ($, { message }) => $.evolve({ refused: message, sent: null }).send(ToastProvider, refused(message)),
			Saved: ($, { value }) => {
				const { sent } = $.model;
				const next = $.evolve({ saved: () => value, sent: null }).emit(Events.Saved({ value }));
				if (!options.startsOver) {
					return next;
				}
				const blank = starting($.props.row);
				return next.evolve({
					asked: [],
					given: () => options.given?.() ?? {},
					values: (typed) => mapped(typed, (field, text) => (Equal.equals(text, sent?.[field]) ? blank[field] : text)),
				});
			},
			Submitted: ($) => {
				if ($.model.sent !== null) {
					return $.model;
				}
				const { errors, input } = read({ ...$.model.values, ...$.model.given });
				const wrong = Object.keys(errors).length > 0 ? {} : wholeErrors(whole, input);
				const asked = $.evolve({ asked: () => [...plans.keys()], wrong: () => wrong, refused: null });
				const next = $.model.refused === null ? asked : asked.send(ToastProvider, settled($.model.refused));
				return Object.keys({ ...errors, ...wrong }).length > 0 ? next : next.evolve({ sent: () => $.model.values }).run(Save.make({ input }));
			},
		},
		parts: (p, model) => {
			const { errors } = read({ ...model.values, ...model.given });
			const errorOf = (field: string) => (model.asked.includes(field) ? errors[field] : undefined) ?? model.wrong[field];
			const start = starting(p.props.row);
			return {
				choice: p.part("button", (b, field: string, value: string) =>
					b.attrs({ "aria-pressed": `${model.values[field] === value}`, type: "button" }).on("click", Message.Changed({ field, value })),
				),
				dirty: Object.entries(start).some(([field, value]) => !Equal.equals(model.values[field], value)),
				error: errorOf,
				flag: p.part("input", (b, field: string) =>
					b
						.attrs({ id: p.id(field), type: "checkbox" })
						.checked(model.values[field] === true)
						.on("change", ({ checked }) => Message.Changed({ field, value: checked })),
				),
				input: p.part("input", (b, field: string) =>
					b
						.attrs({ ...plans.get(field)?.attrs, "aria-invalid": `${errorOf(field) !== undefined}`, id: p.id(field), name: field })
						.value(String(model.values[field] ?? ""))
						.on("input", ({ value }) => Message.Changed({ field, value })),
				),
				kinds: new Map([...plans].map(([field, plan]) => [field, plan.kind])),
				label: p.part("label", (b, field: string) => b.attr("for", p.id(field))),
				root: p.part("form", (b) => b.attr("novalidate", "").on("submit", Message.Submitted())),
				saved: model.saved,
				saving: model.sent !== null,
			};
		},
	});
	return { Form, Message, Save };
}

// A check over several fields, such as a serving that fits the bottle, speaks once every field is right by itself.
function wholeErrors(whole: Schema.Codec<Values, unknown>, input: Values): Readonly<Record<string, string>> {
	const result = SchemaParser.decodeUnknownResult(whole)(input);
	if (result._tag === "Success") {
		return {};
	}
	return Object.fromEntries(formatIssue(result.failure).issues.map(({ message, path }) => [String(path?.[0] ?? ""), message]));
}

function mapped(values: Values, change: (field: string, value: unknown) => unknown): Values {
	return Object.fromEntries(Object.entries(values).map(([field, value]) => [field, change(field, value)]));
}

function entry(field: string, plan: FieldPlan | undefined): readonly (readonly [string, FieldPlan])[] {
	return plan === undefined ? [] : [[field, plan]];
}
