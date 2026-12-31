import { Cause, Effect, Equal, type Exit, Fiber, Option, Redacted, Schema, SchemaParser, Stream } from "effect";
import { Command, Renderer, Subscription, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Toaster, ToastProvider } from "effect/ui/kit";
import { Drafts, encodeKept, NOTHING, readKept, recordOf, settleKept, writeKept } from "#effectui/form/drafts.ts";
import { casesAround, defaultsOf, hasDates, lower, type Plan, type Reading, read, shownMoment, typedAs, type Values } from "#effectui/form/lower.ts";
import { MoveFocus } from "#effectui/form/moveFocus.ts";
import { refused, sends, settled, wordsOf } from "#effectui/platform.ts";
import { rejectedField } from "@shivaedev/errors/rejectedField.ts";
import { formatIssue } from "@shivaedev/form/formatIssue.ts";

export const Record = Schema.Record(Schema.String, Schema.Unknown);
const Message = UiSchema.TaggedEnum({
	Changed: { also: Record, at: Schema.NullOr(Schema.Number), path: Schema.String, save: Schema.Boolean, value: Schema.Unknown },
	Filled: { save: Schema.Boolean, values: Record },
	Left: { id: Schema.String, path: Schema.String },
	Pressed: {},
	ReceivedProps: {},
	Refused: { field: Schema.NullOr(Schema.String), message: Schema.String },
	Restored: { byHand: Schema.Array(Schema.String), start: Record, typed: Record },
	Saved: { value: Schema.Unknown },
	StartedOver: {},
	Submitted: { alone: Schema.Boolean },
});
export const Events = UiSchema.TaggedEnum({ Saved: { value: Schema.Unknown } });
export const OWN_KEY = "~key";
export const GIVEN = "~given";
export interface Given {
	readonly live: Live;
	readonly fills: readonly Values[];
	readonly turn: number;
}
export interface Live {
	alone: boolean;
	readonly names: Map<string, string>;
	readonly offers: Map<string, { readonly among: readonly unknown[]; readonly must: boolean }>;
	readonly said: Set<string>;
}
export interface More {
	readonly sets?: ((value: unknown) => Values) | undefined;
}

const Told = Schema.Struct({ again: Schema.Boolean, id: Schema.String, what: Schema.Literals(["left", "refused", "saved"]) });
const Model = Schema.Struct({
	again: Schema.Boolean,
	asked: Schema.Array(Schema.String),
	before: Schema.Boolean,
	byHand: Schema.Array(Schema.String),
	kept: Record,
	opened: Schema.Boolean,
	refused: Schema.NullOr(Schema.Struct({ field: Schema.NullOr(Schema.String), message: Schema.String })),
	saved: Schema.NullOr(Schema.Unknown),
	sent: Schema.NullOr(Schema.Struct({ input: Record, newer: Schema.Boolean, typed: Record })),
	start: Record,
	submitted: Schema.Boolean,
	told: Schema.NullOr(Told),
	typed: Record,
});
const Root = Html.ref("FormRoot", "form");

const DOUBLE_TAP_MS = 500;
interface Saving {
	readonly asked: Values;
	readonly fiber: Fiber.Fiber<unknown, unknown>;
}
type Input<M> = View.Tags<Html.Elements, M>["input"];
type State = Pick<typeof Model.Type, "byHand" | "kept" | "start" | "typed">;
export interface CoreCommand<R> {
	readonly name: string;
	readonly payload: Schema.Struct<Schema.Struct.Fields>;
	readonly run: (input: Values) => Effect.Effect<unknown, unknown, R>;
	readonly subject?: string | undefined;
}

export function formCore<R>({ name, payload, run, subject }: CoreCommand<R>, shown: ReadonlySet<string>, focuses = true) {
	const plan = lower(payload.ast);
	const accepts = checked(payload);
	const asksForDates = hasDates(plan);
	const moves = (to: "first" | "wrong") => (focuses ? [MoveFocus.make({ ref: Root, to })] : []);
	const starting = (): Values => defaultsOf(plan);
	const whole = (props: Values) => plan.every(([field, { kind, optional }]) => field in props || optional || kind === "constant");
	const holds = (props: Values, field: string) => field in props || (whole(props) && plan.some(([name]) => name === field));
	const rowIn = (props: Values) => Object.fromEntries(plan.flatMap(([field]) => (field in props ? [[field, props[field]]] : [])));
	const keyOf = (props: Values) => [name, subject ?? "", recordOf(plan, props), props[OWN_KEY] ?? ""].join(" ");
	const kept = ({ byHand, start, typed }: State) => encodeKept(plan, { byHand, start, typed }, starting());
	function reading({ kept, start, typed }: State, props: Values): Reading {
		const offers: Live["offers"] = (props[GIVEN] as Given | undefined)?.live.offers ?? new Map();
		const from = { base: { ...start, ...props, ...kept }, defaults: start };
		const now = read(
			plan,
			{ ...from, typed: offers.size === 0 ? typed : offered(typed, offers, read(plan, { ...from, typed: {} }, accepts).drafts) },
			accepts,
		);
		const unpicked = [...offers].flatMap(([path, { among, must }]) =>
			must && now.drafts[path] === "" && !among.includes("") ? [[path, "Pick one"]] : [],
		);
		return unpicked.length === 0 ? now : { ...now, wrong: { ...Object.fromEntries(unpicked), ...now.wrong } };
	}
	function unsettled(state: State, page: Values): Values {
		const props = { ...page, [GIVEN]: undefined };
		const boxes = reading(state, props).drafts;
		const without = reading({ ...state, typed: {} }, props).drafts;
		return Object.fromEntries(Object.entries(state.typed).filter(([path]) => !(path in boxes && Equal.equals(boxes[path], without[path]))));
	}
	function savedInto(props: Values, input: Values, answer: unknown): Values {
		const sent = Object.fromEntries(plan.flatMap(([field]) => (holds(props, field) ? [[field, input[field]]] : [])));
		const row = Schema.is(Record)(answer) ? Object.fromEntries(Object.entries(answer).filter(([field]) => holds(props, field))) : {};
		const both = { ...sent, ...row };
		const state = { byHand: [], kept: both, start: starting(), typed: {} };
		return recordOf(plan, both) === recordOf(plan, props) && Object.keys(reading(state, props).wrong).length === 0 ? both : sent;
	}
	const saves = new Map<string, Saving>();
	const lastSave = (props: Values, typed: Values) => {
		const last = saves.get(keyOf(props));
		return last !== undefined && Equal.equals(last.asked, { ...rowIn(props), typed }) ? last : undefined;
	};
	class Save extends Command.Service<Save>()(`${name}/Save`, {
		args: { asked: Record, draft: Schema.String, input: Record, typed: Record },
		success: Message,
	}) {
		static readonly layer = this.toLayer(
			sends(
				{
					// The save belongs to the person, not to the form: closing the form while it runs neither stops it nor leaves its draft behind.
					run: Effect.fnUntraced(function* ({
						asked,
						draft,
						input,
						typed,
					}: {
						readonly asked: Values;
						readonly draft: string;
						readonly input: Values;
						readonly typed: Values;
					}) {
						const half = asksForDates ? yield* halfTyped : undefined;
						if (half !== undefined) {
							return yield* Effect.fail(half);
						}
						const store = yield* Drafts;
						const toaster = yield* Effect.serviceOption(Toaster);
						const tells = (fiber: Saving["fiber"]) =>
							Effect.onInterrupt(Fiber.join(fiber), () => Effect.sync(() => fiber.addObserver((exit) => tellAfter(exit, toaster))));
						const last = saves.get(draft);
						if (last !== undefined && Equal.equals(last.asked, asked)) {
							return yield* tells(last.fiber);
						}
						const fiber = yield* Effect.forkDetach(
							Effect.tap(
								Effect.catchDefect(run(input), (bug) => Effect.andThen(Effect.logError("A save crashed", bug), Effect.fail(bug))),
								() => Effect.sync(() => store !== undefined && settleKept(store, draft, typed)),
							),
							{ startImmediately: true },
						);
						saves.set(draft, { asked, fiber });
						fiber.addObserver(({ _tag }) =>
							setTimeout(() => saves.get(draft)?.fiber === fiber && saves.delete(draft), _tag === "Success" ? DOUBLE_TAP_MS : 0),
						);
						return yield* tells(fiber);
					}),
				},
				{
					onFailure: (error) => Message.Refused(Option.getOrElse(rejectedField(error), () => ({ field: null, message: wordsOf(error) }))),
					onSuccess: (value) => Message.Saved({ value }),
				},
			),
		);
	}
	function sending<Step extends { readonly model: unknown }>(step: Step, props: Values, alone: boolean): Step {
		const next = step as any;
		const model = step.model as typeof Model.Type;
		if (model.sent !== null) {
			return alone && !Equal.equals(model.sent.typed, model.typed) ? next.evolve({ again: true }) : next;
		}
		const now = reading({ ...model, typed: seen(model, props) }, props);
		if (alone && same(now, reading({ ...model, typed: {} }, props))) {
			return next;
		}
		const tried = next.evolve({ refused: null, submitted: true, told: () => null });
		const quiet = model.refused === null ? tried : tried.send(ToastProvider, settled(model.refused.message));
		return Object.keys(now.wrong).length > 0
			? quiet.evolve({ told: () => refusedAgain(model) }).run(...moves("wrong"))
			: quiet
					.evolve({ sent: { input: now.input, newer: false, typed: model.typed } })
					.run(Save.make({ asked: { ...rowIn(props), typed: model.typed }, draft: keyOf(props), input: now.input, typed: kept(model).typed }));
	}
	const Form = Html.component({
		events: Events,
		message: Message,
		model: Model,
		name,
		props: Record,
		restore: false,
	}).make({
		init: () => ({
			again: false,
			asked: [],
			before: false,
			byHand: [],
			kept: {},
			opened: false,
			refused: null,
			saved: null,
			sent: null,
			start: starting(),
			submitted: false,
			told: null,
			typed: {},
		}),
		onPropsChange: (props, previous) => {
			const given = props[GIVEN] as Given | undefined;
			const before = previous[GIVEN] as Given | undefined;
			if (given !== undefined && before !== undefined && given.live.names.size === 0) {
				given.live.alone = before.live.alone;
				before.live.names.forEach((label, path) => given.live.names.set(path, label));
				before.live.offers.forEach((offer, path) => given.live.offers.set(path, offer));
			}
			if (given?.turn !== before?.turn) {
				return Message.Filled({
					save: given?.live.alone === true,
					values: Object.assign({}, ...(given?.fills.slice((before?.turn ?? 0) - given.turn) ?? [])),
				});
			}
			return Equal.equals(rowIn(props), rowIn(previous)) ? undefined : Message.ReceivedProps();
		},
		subscriptions: ({ model, props }) => {
			const draft = keyOf(props);
			if (!model.opened) {
				return [
					Subscription.make("open", draft, (key) =>
						Stream.fromEffect(Effect.map(Drafts, (store) => Message.Restored(store === undefined ? NOTHING : readKept(plan, store, key, shown)))),
					),
				];
			}
			return [
				Subscription.make("late", [draft, [...shown].join(" ")], ([key]) =>
					Stream.unwrap(
						Effect.map(Drafts, (store) => {
							const late = store === undefined ? NOTHING : readKept(plan, store, key, shown);
							return Object.keys(late.typed).some((path) => !(path in model.typed)) ? Stream.succeed(Message.Restored(late)) : Stream.empty;
						}),
					),
				),
				Subscription.make("keep", [draft, JSON.stringify(kept(model))], ([key]) =>
					Stream.fromEffectDrain(Effect.map(Drafts, (store) => store !== undefined && writeKept(store, key, kept(model), shown))),
				),
			];
		},
		update: {
			Changed: ($, { also, at, path, save, value }) => {
				const { drafts } = reading($.model, $.props);
				const boxes = at === null ? [] : (drafts[path] as readonly unknown[]);
				const next =
					at === null ? value : Array.from({ length: Math.max(boxes.length, at + 1) }, (_, index) => (index === at ? value : (boxes[index] ?? "")));
				const changed = $.evolve({
					byHand: (byHand) => [...new Set([...byHand.filter((hand) => !(hand in also)), path])].sort(),
					refused: (refused) => answered(refused, { ...also, [path]: next }),
					told: () => null,
					typed: (typed) => ({ ...typed, ...casesAround(plan, path, drafts), ...also, [path]: next }),
				});
				return save ? sending(changed, $.props, true) : changed;
			},
			Filled: ($, { save, values }) => {
				const given = typedAs(plan, values);
				const filled = $.evolve({
					refused: (refused) => answered(refused, given),
					byHand: (byHand) => byHand.filter((hand) => !(hand in given)),
					typed: (typed) => ({ ...typed, ...given }),
				});
				return save ? sending(filled, $.props, true) : filled;
			},
			Left: ($, { id, path }) => {
				const { asked, submitted, typed } = $.model;
				if (submitted || asked.includes(id) || !(path in typed)) {
					return $.model;
				}
				const next = $.evolve({ asked: () => [...asked, id].sort() });
				return id in reading($.model, $.props).wrong ? next.evolve({ told: () => ({ again: false, id, what: "left" as const }) }) : next;
			},
			Pressed: ($) => $.model,
			ReceivedProps: ($) =>
				$.evolve({
					kept: {},
					sent: (sent) => (sent === null ? null : { ...sent, newer: true }),
					typed: () => unsettled({ ...$.model, kept: {} }, $.props),
				}),
			Refused: ($, { field, message }) => {
				const next = $.evolve({ again: false, refused: () => ({ field, message }), sent: () => null });
				return field === null
					? next.send(ToastProvider, refused(message))
					: next.evolve({ told: () => refusedAgain($.model) }).run(...moves("wrong"));
			},
			Restored: ($, { byHand, start, typed }) => {
				const state = { ...$.model, start: { ...$.model.start, ...start }, typed: { ...typed, ...$.model.typed } };
				const left = unsettled(state, $.props);
				const restored = $.evolve({
					before: $.model.before || Object.keys(typed).some((path) => path in left && !(path in $.model.typed)),
					byHand: (now) => [...new Set([...now, ...byHand.filter((path) => path in left)])].sort(),
					opened: true,
					start: () => state.start,
					typed: () => left,
				});
				return Object.keys(left).length > 0 && lastSave($.props, left) !== undefined ? sending(restored, $.props, false) : restored;
			},
			Saved: ($, { value }) => {
				const { again, sent } = $.model;
				const startsOver = Object.keys(sent?.typed ?? {}).some((path) => !holds($.props, path.split(".")[0] ?? ""));
				const alone = ($.props[GIVEN] as Given | undefined)?.live.alone === true;
				const saved = $.evolve({
					again: false,
					asked: [],
					before: false,
					kept: () => (sent?.newer === false ? savedInto($.props, sent.input, value) : {}),
					saved: () => value,
					sent: null,
					start: starting,
					submitted: false,
					told: () => ({ again: false, id: "", what: "saved" as const }),
					typed: (typed) => Object.fromEntries(Object.entries(typed).filter(([path, draft]) => !Equal.equals(draft, sent?.typed[path]))),
				}).emit(Events.Saved({ value }));
				return again ? sending(saved, $.props, true) : startsOver && !alone ? saved.run(...moves("first")) : saved;
			},
			StartedOver: ($) =>
				$.evolve({ asked: [], before: false, byHand: [], refused: null, start: starting, submitted: false, told: () => null, typed: () => ({}) }),
			Submitted: ($, { alone }) => {
				const typedStep = (input: Values) => $.evolve({}).run(Save.make({ asked: {}, draft: "", input, typed: {} }));
				return sending($.evolve({}), $.props, alone) as ReturnType<typeof typedStep>;
			},
		},
		parts: (p, model) => {
			const now = reading(model, p.props);
			const own = Object.entries(now.wrong).filter(([path]) => model.submitted || model.asked.includes(path));
			const visible = model.refused?.field == null ? own : [...own, [model.refused.field, model.refused.message] as const];
			const dirty = !same(now, reading({ ...model, typed: {} }, p.props));
			const wrongAt = (id: string) => visible.some(([wrong]) => wrong === id);
			const described = (...ids: readonly string[]) => {
				const wrong = ids.filter(wrongAt);
				return {
					"aria-describedby": wrong.length > 0 ? wrong.map((id) => `${p.id(id)}-error`).join(" ") : undefined,
					"aria-invalid": `${wrong.length > 0}` as const,
				};
			};
			const picks = (path: string, value: unknown) => Equal.equals(now.drafts[path] ?? null, value);
			const has = (path: string, value: unknown) => ((now.drafts[path] ?? []) as readonly unknown[]).some((each) => Equal.equals(each, value));
			const toggled = (path: string, value: unknown, among: readonly unknown[]) => [
				...((now.drafts[path] ?? []) as readonly unknown[]).filter((each) => !among.some((one) => Equal.equals(one, each))),
				...among.filter((one) => has(path, one) !== Equal.equals(one, value)),
			];
			const changed = (path: string, live: Live, value: unknown, more: More = {}) =>
				Message.Changed({ also: more.sets?.(value) ?? {}, at: null, path, save: live.alone, value });
			const option = p.part(
				"input",
				(b, path: string, value: unknown, name: string, live: Live, among: readonly unknown[] | undefined, more: More = {}) =>
					b
						.attrs({
							"aria-describedby": wrongAt(path) ? `${p.id(path)}-error` : undefined,
							"aria-label": name,
							name: p.id(path),
							type: among === undefined ? "radio" : "checkbox",
						})
						.class("peer sr-only")
						.checked(among === undefined ? picks(path, value) : has(path, value))
						.on("change", changed(path, live, among === undefined ? value : toggled(path, value, among), more)),
			);
			return {
				before: model.before && dirty,
				dirty,
				drafts: now.drafts,
				errorId: (id: string) => `${p.id(id)}-error`,
				failed: model.refused !== null,
				flag: p.part("input", (b, path: string, live: Live, more: More = {}) =>
					b
						.attrs({ ...described(path), id: p.id(path), type: "checkbox" })
						.checked(now.drafts[path] === true)
						.on("change", ({ checked }) => changed(path, live, checked, more)),
				),
				hasLines: (path: string) => String(reading({ ...model, typed: {} }, p.props).drafts[path] ?? "").includes("\n"),
				input: p.part(["input", "textarea"], (b, path: string, field: Plan, at: number | null = null, more: More = {}) => {
					const id = at === null ? path : `${path}.${at}`;
					const text = field.kind === "list" ? field.item : field;
					const draft = at === null ? now.drafts[path] : (now.drafts[path] as readonly string[])[at];
					const secret = text.kind === "secret";
					const box = b as Input<typeof Message.Type>;
					return box
						.attrs({ ...("attrs" in text && text.attrs), ...(at === null ? described(path) : described(id, path)), id: p.id(id), name: id })
						.value(secret && Redacted.isRedacted(draft) ? String(Redacted.value(draft)) : String(draft ?? ""))
						.on("blur", Message.Left({ id, path }))
						.on("input", ({ value }) => {
							const given = secret ? Redacted.make(value) : value;
							const found =
								more.sets !== undefined && "read" in text
									? field.nullable && value.trim() === ""
										? { value: null }
										: text.read(given)
									: { wrong: "" };
							return Message.Changed({ also: "value" in found ? (more.sets?.(found.value) ?? {}) : {}, at, path, save: false, value: given });
						});
				}),
				label: p.part("label", (b, path: string) => b.attr("for", p.id(path))),
				legend: p.part("legend", (b, path: string) => b.attr("id", `${p.id(path)}-legend`)),
				moment: p.part("input", (b, path: string, part: "date" | "time", zone: string) => {
					const shown = shownMoment(now.drafts[path], zone);
					return b
						.attrs({ ...described(path), id: p.id(`${path}.${part}`), name: path, type: part })
						.value(shown[part])
						.on("input", ({ value }) => Message.Changed({ also: {}, at: null, path, save: false, value: { ...shown, [part]: value } }));
				}),
				over: p.part("button", (b) => b.attr("type", "button").on("click", Message.StartedOver())),
				pick: p.part("label", (b, path: string, value: unknown, name: string, live: Live, among?: readonly unknown[], more: More = {}) =>
					b.children(option(new Html.VoidElement("input") as unknown as Input<never>, path, value, name, live, among, more)),
				),
				picks: p.part("fieldset", (b, path: string, kind: "group" | "radiogroup", required: boolean) =>
					b.attrs({
						"aria-invalid": wrongAt(path) ? "true" : undefined,
						"aria-labelledby": `${p.id(path)}-legend`,
						"aria-required": required && kind === "radiogroup" ? "true" : undefined,
						role: kind,
					}),
				),
				plan,
				root: p.part("form", (b, live: Live) => {
					const form = b
						.ref(Root)
						.attr("novalidate", "")
						.on("submit", Message.Submitted({ alone: live.alone }));
					return live.alone ? (form as unknown as Input<typeof Message.Type>).on("change", Message.Submitted({ alone: true })) : form;
				}),
				// Not the button's own `disabled`, which drops the focus of whoever pressed it. A press takes no focus either: the field being left
				// would show its error and move the button away before the click lands.
				save: p.part("button", (b) =>
					b
						.attrs({ "aria-disabled": model.sent === null ? undefined : "true", type: "submit" })
						.on("mousedown", Message.Pressed(), { preventDefault: true }),
				),
				saved: model.saved,
				saving: model.sent !== null,
				select: p.part("select", (b, path: string, values: readonly unknown[], live: Live, more: More = {}) =>
					b
						.attrs({ ...described(path), id: p.id(path) })
						.value(String(values.findIndex((value) => picks(path, value))))
						.on("change", ({ value }) => changed(path, live, values[Number(value)], more)),
				),
				shows: (values: Values) => Object.entries(typedAs(plan, values)).every(([path, value]) => Equal.equals(now.drafts[path] ?? "", value ?? "")),
				told: model.told,
				valueAt: (path: string) => valueAt(now, path),
				wrong: visible,
			};
		},
	});
	return { Form, keyOf, Message, Save };
}

const answered = (refused: (typeof Model.Type)["refused"], drafts: Values) =>
	refused !== null && refused.field !== null && refused.field in drafts ? { ...refused, field: null } : refused;

function offered(typed: Values, offers: Live["offers"], row: Values): Values {
	return Object.fromEntries(
		Object.entries(typed).flatMap(([path, draft]) => {
			const offer = offers.get(path);
			const stands = (value: unknown) => [...(offer?.among ?? []), ...[row[path]].flat()].some((each) => Equal.equals(each, value));
			return offer === undefined ? [[path, draft]] : Array.isArray(draft) ? [[path, draft.filter(stands)]] : stands(draft) ? [[path, draft]] : [];
		}),
	);
}

function tellAfter(exit: Exit.Exit<unknown, unknown>, toaster: Option.Option<Toaster["Service"]>) {
	if (Option.isSome(toaster) && exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause)) {
		const error = Cause.squash(exit.cause);
		const words = Option.match(rejectedField(error), { onNone: () => wordsOf(error), onSome: ({ message }) => message });
		Effect.runFork(toaster.value.add({ ...refused(words).toast, title: `Not saved. ${words}` }));
	}
}

const halfTyped = Renderer.Refs.use((refs) => refs.lookup(Root)).pipe(
	Effect.map((form) => {
		const boxes =
			Option.isSome(form) && typeof HTMLFormElement !== "undefined" && form.value instanceof HTMLFormElement
				? [...form.value.querySelectorAll("input")]
				: [];
		const half = boxes.find(({ validity }) => validity.badInput);
		return half && { _tag: "HalfTyped", field: half.name, message: half.type === "time" ? "Finish the time" : "Finish the date" };
	}),
);

const refusedAgain = ({ told }: { readonly told: typeof Told.Type | null }) => ({ again: told?.again === false, id: "", what: "refused" as const });

const covered = (names: ReadonlyMap<string, string>, path: string) => [...names.keys()].some((name) => path === name || path.startsWith(`${name}.`));

function seen({ byHand, typed }: typeof Model.Type, props: Values): Values {
	const names = (props[GIVEN] as Given | undefined)?.live.names;
	return names === undefined ? typed : Object.fromEntries(Object.entries(typed).filter(([path]) => !byHand.includes(path) || covered(names, path)));
}

function valueAt({ input, wrong }: ReturnType<typeof read>, path: string): unknown {
	return Object.keys(wrong).some((at) => at === path || at.startsWith(`${path}.`))
		? undefined
		: path.split(".").reduce<unknown>((from, name) => (from as Values | null | undefined)?.[name], input);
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
