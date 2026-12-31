import { type Effect, Equal, Option, Redacted, Schema, SchemaParser } from "effect";
import { Command, UiSchema } from "effect/ui";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import { defaultsOf, lower, type Plan, read, type Values } from "#effectui/form/lower.ts";
import { refused, sends, settled, wordsOf } from "#effectui/platform.ts";
import { rejectedField } from "@shivaedev/errors/rejectedField.ts";
import { formatIssue } from "@shivaedev/form/formatIssue.ts";

export const Record = Schema.Record(Schema.String, Schema.Unknown);
const Message = UiSchema.TaggedEnum({
	Changed: { at: Schema.NullOr(Schema.Number), path: Schema.String, value: Schema.Unknown },
	ReceivedProps: {},
	Refused: { field: Schema.NullOr(Schema.String), message: Schema.String },
	Saved: { value: Schema.Unknown },
	Submitted: {},
});
export const Events = UiSchema.TaggedEnum({ Saved: { value: Schema.Unknown } });

type Input<M> = View.Tags<Html.Elements, M>["input"];
interface State {
	readonly kept: Values;
	readonly start: Values;
	readonly typed: Values;
}

export function formCore<R>(name: string, payload: Schema.Struct<Schema.Struct.Fields>, run: (input: Values) => Effect.Effect<unknown, unknown, R>) {
	const plan = lower(payload.ast);
	const accepts = checked(payload);
	const starting = (): Values => defaultsOf(plan);
	function reading({ kept, start, typed }: State, props: Values) {
		return read(plan, { base: { ...start, ...props, ...kept }, defaults: start, typed }, accepts);
	}
	function unsettled(state: State, props: Values): Values {
		return Object.keys(state.typed).reduce((typed, path) => {
			const { [path]: _, ...rest } = typed;
			return same(reading({ ...state, typed }, props), reading({ ...state, typed: rest }, props)) ? rest : typed;
		}, state.typed);
	}
	class Save extends Command.Service<Save>()(`${name}/Save`, { args: { input: Record }, success: Message }) {
		static readonly layer = this.toLayer(
			sends(
				{ run: ({ input }: { readonly input: Values }) => run(input) },
				{
					onFailure: (error) => Message.Refused(Option.getOrElse(rejectedField(error), () => ({ field: null, message: wordsOf(error) }))),
					onSuccess: (value) => Message.Saved({ value }),
				},
			),
		);
	}
	const Form = Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({
			asked: Schema.Array(Schema.String),
			// What was saved into a prop, until the page hands in the saved row.
			kept: Record,
			refused: Schema.NullOr(Schema.Struct({ field: Schema.NullOr(Schema.String), message: Schema.String })),
			saved: Schema.NullOr(Schema.Unknown),
			sent: Schema.NullOr(Schema.Struct({ input: Record, newer: Schema.Boolean, typed: Record })),
			start: Record,
			submitted: Schema.Boolean,
			typed: Record,
		}),
		name,
		props: Record,
	}).make({
		init: () => ({ asked: [], kept: {}, refused: null, saved: null, sent: null, start: starting(), submitted: false, typed: {} }),
		onPropsChange: (props, previous) => (Equal.equals(props, previous) ? undefined : Message.ReceivedProps()),
		update: {
			Changed: ($, { at, path, value }) => {
				const boxes = at === null ? [] : (reading($.model, $.props).drafts[path] as readonly unknown[]);
				const next =
					at === null ? value : Array.from({ length: Math.max(boxes.length, at + 1) }, (_, index) => (index === at ? value : (boxes[index] ?? "")));
				return $.evolve({
					refused: (refused) => (refused?.field === path ? { ...refused, field: null } : refused),
					asked: (asked) => [...new Set([...asked, at === null ? path : `${path}.${at}`])].sort(),
					typed: (typed) => ({ ...typed, [path]: next }),
				});
			},
			ReceivedProps: ($) =>
				$.evolve({
					kept: {},
					sent: (sent) => (sent === null ? null : { ...sent, newer: true }),
					typed: () => unsettled({ ...$.model, kept: {} }, $.props),
				}),
			Refused: ($, { field, message }) => $.evolve({ refused: { field, message }, sent: null }).send(ToastProvider, refused(message)),
			// A field the page hands in keeps what was saved; any other starts over for the next record.
			Saved: ($, { value }) => {
				const { sent } = $.model;
				const inProps = Object.entries(sent?.input ?? {}).filter(([name]) => name in $.props);
				return $.evolve({
					asked: [],
					kept: () => (sent?.newer === false ? Object.fromEntries(inProps) : {}),
					saved: () => value,
					sent: null,
					start: starting,
					submitted: false,
					typed: (typed) => Object.fromEntries(Object.entries(typed).filter(([path, draft]) => !Equal.equals(draft, sent?.typed[path]))),
				}).emit(Events.Saved({ value }));
			},
			Submitted: ($) => {
				if ($.model.sent !== null) {
					return $.model;
				}
				const { input, wrong } = reading($.model, $.props);
				const tried = $.evolve({ refused: null, submitted: true });
				const next = $.model.refused === null ? tried : tried.send(ToastProvider, settled($.model.refused.message));
				return Object.keys(wrong).length > 0 ? next : next.evolve({ sent: { input, newer: false, typed: $.model.typed } }).run(Save.make({ input }));
			},
		},
		parts: (p, model) => {
			const now = reading(model, p.props);
			const own = Object.entries(now.wrong).filter(([path]) => model.submitted || model.asked.includes(path));
			const visible = model.refused?.field == null ? own : [...own, [model.refused.field, model.refused.message] as const];
			return {
				dirty: !same(now, reading({ ...model, typed: {} }, p.props)),
				drafts: now.drafts,
				flag: p.part("input", (b, path: string) =>
					b
						.attrs({ id: p.id(path), type: "checkbox" })
						.checked(now.drafts[path] === true)
						.on("change", ({ checked }) => Message.Changed({ at: null, path, value: checked })),
				),
				input: p.part(["input", "textarea"], (b, path: string, field: Plan, at: number | null = null) => {
					const id = at === null ? path : `${path}.${at}`;
					const text = field.kind === "list" ? field.item : field;
					const draft = at === null ? now.drafts[path] : (now.drafts[path] as readonly string[])[at];
					const secret = text.kind === "secret";
					const box = b as Input<typeof Message.Type>;
					return box
						.attrs({ ...("attrs" in text && text.attrs), "aria-invalid": `${visible.some(([wrong]) => wrong === id)}`, id: p.id(id), name: id })
						.value(secret && Redacted.isRedacted(draft) ? String(Redacted.value(draft)) : String(draft ?? ""))
						.on("input", ({ value }) => Message.Changed({ at, path, value: secret ? Redacted.make(value) : value }));
				}),
				label: p.part("label", (b, path: string) => b.attr("for", p.id(path))),
				pick: p.part((b, path: string, value: unknown, mayClear: boolean) => {
					const picked = Equal.equals(now.drafts[path], value);
					return b
						.attrs({ "aria-pressed": `${picked}`, type: "button" })
						.on("click", Message.Changed({ at: null, path, value: picked && mayClear ? null : value }));
				}),
				plan,
				root: p.part("form", (b) => b.attr("novalidate", "").on("submit", Message.Submitted())),
				saved: model.saved,
				saving: model.sent !== null,
				wrong: visible,
			};
		},
	});
	return { Form, Message, Save };
}

function same(one: ReturnType<typeof read>, other: ReturnType<typeof read>): boolean {
	return Equal.equals(one.input, other.input) && Equal.equals(one.wrong, other.wrong);
}

function checked(payload: Schema.Top) {
	const decode = SchemaParser.decodeUnknownResult(Schema.toType(payload) as unknown as Schema.Codec<unknown, unknown>);
	return (input: Values): Readonly<Record<string, string>> => {
		const result = decode(input, { errors: "all" });
		return result._tag === "Success"
			? {}
			: Object.fromEntries(formatIssue(result.failure).issues.map(({ message, path }) => [(path ?? []).map(String).join("."), message]));
	};
}
