import { Equal } from "effect";
import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "cn";
import type { Always, Core, Shows } from "#effectui/form/form.ts";
import type { Live, More } from "#effectui/form/formCore.ts";
import { type Group, mayBeBlank, type Plan, typedAs, type Values } from "#effectui/form/lower.ts";
import { buttonClass, INPUT as BOX } from "#effectui/ui.ts";

export type Parts = Component.Headless.Parts<Core["Form"]>;

const INPUT = cn(BOX, "h-11");
const QUIET = "text-muted-foreground text-sm";
const DESTRUCTIVE = "text-destructive text-sm";
const LABEL = "block text-sm font-medium";
const PICK =
	"has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-ring/50 relative flex min-h-11 cursor-pointer items-center rounded-md border px-3 text-sm has-focus-visible:ring-[3px]";

// The styled pieces of an app. Children keep what they need in the type, because each helper is generic over them.
export function pieces<A, Fills = Values>(h: Html.H<never>, form: Parts, live: Live, fill: (values: Values) => never) {
	const set = fill as (values: Fills) => never;
	return {
		autosave: (words = "Saves by itself") => {
			live.alone = true;
			return form.failed && !form.saving
				? h.p.class(DESTRUCTIVE, "flex items-center gap-2").children("Not saved.", form.save(h.button.class("underline")).children("Try again"))
				: h.p.class(QUIET).children(form.saving ? "Saving…" : form.dirty ? "Not saved yet" : words);
		},
		dirty: form.dirty,
		h,
		hint: (text: string) => h.p.class(QUIET).children(text),
		button: (label: string, { sets }: { readonly sets: Fills }) =>
			h.button
				.attrs({ "aria-pressed": `${form.shows(sets as Values)}`, type: "button" })
				.class("aria-pressed:bg-primary aria-pressed:text-primary-foreground min-h-11 rounded-md border px-3 text-sm")
				.on("click", set(sets))
				.children(label),
		row: <const C extends View.Children<never>>(...children: C) =>
			h.div.class("flex flex-wrap items-end gap-3").children(children) as unknown as View.Element<
				never,
				Shows<Extract<Always<C>, string>> | Exclude<View.Requirements<C>, Shows<string>>
			>,
		save: (label: string, busy = "Saving…") =>
			form
				.save(h.button.class(buttonClass("default", "h-11 grow basis-32 max-sm:w-full aria-disabled:opacity-50 sm:grow-0")))
				.children(form.saving ? busy : label),
		saved: form.saved as A | null,
		set,
	};
}

export function leftover(h: Html.H<never>, form: Parts, { said }: Live) {
	const words = form.wrong.filter(([path]) => !said.has(path)).map(([, wrong]) => wrong);
	return words.length > 0 && h.p.class(DESTRUCTIVE).children([...new Set(words)].join(". "));
}

// The one place a form speaks from, there before it has anything to say.
export function spoken(h: Html.H<never>, form: Parts, { names }: Live) {
	const { told } = form;
	const said = form.saving ? "Saving…" : told === null ? "" : told.what === "saved" ? "Saved" : wrongWords(form, names, told);
	return h.div
		.attr("role", "status")
		.class("sr-only")
		.children(said !== "" && h.p.key(`${told?.what}${told?.again}`).children(said));
}

export function fromBefore(h: Html.H<never>, form: Parts) {
	return (
		form.before
		&& h.p
			.class(QUIET, "flex items-center gap-2")
			.children("This is your text from before.", form.over(h.button.class("underline")).children("Start over"))
	);
}

function wrongWords({ wrong }: Parts, names: Live["names"], { id, what }: NonNullable<Parts["told"]>) {
	const order = [...names.keys()];
	const named = ([path, words]: readonly [string, string]) => (names.has(path) ? `${names.get(path)}: ${words}` : words);
	if (what === "left") {
		return wrong
			.filter(([path]) => path === id)
			.map(named)
			.join("");
	}
	const [first, ...more] = [...wrong].sort(([one], [other]) => place(order, one) - place(order, other));
	return first === undefined ? "" : `Not saved. ${named(first)}.${more.length > 0 ? ` ${more.length} more to fix.` : ""}`;
}

function place(order: readonly string[], path: string) {
	const at = order.indexOf(path);
	return at === -1 ? order.length : at;
}

type Words = Readonly<Record<string, string>>;
type Choices = readonly (readonly [value: unknown, word: string])[];
interface Options extends More {
	readonly autocomplete?: string;
	readonly label?: "hidden";
	readonly placeholder?: string;
	readonly zone?: string;
}
type Drawn = (control: unknown) => View.Content<never>;
type Given = Words | Choices | Options | undefined;
type Draw = (path: string, plan: Plan, label: string, given: Given, more: Options) => View.Content<never> | null;
const MOST_BUTTONS = 6;

function titled(label: string, plan: Plan) {
	const unit = plan.kind === "list" ? plan.item.unit : "unit" in plan ? plan.unit : undefined;
	const more = [unit, mayBeBlank(plan) ? "optional" : undefined].filter((word) => word !== undefined);
	return more.length > 0 ? `${label} (${more.join(", ")})` : label;
}

export function controls(
	h: Html.H<never>,
	form: Parts,
	live: Live,
	group: Group,
	prefix = "",
	scope = { group, prefix },
): Readonly<Record<string, unknown>> {
	const inScope = <G>(given: G): G => {
		const { sets } = (given ?? {}) as Options;
		return sets === undefined ? given : { ...given, sets: (value: unknown) => typedAs(scope.group, sets(value), scope.prefix) };
	};
	const errors = (...ids: readonly string[]) =>
		form.wrong
			.filter(([wrong]) => ids.includes(wrong))
			.map(([id, words]) => {
				live.said.add(id);
				return h.p.key(id).attr("id", form.errorId(id)).class(DESTRUCTIVE).children(words);
			});
	const name = (look: Options) => (look.label === "hidden" ? "sr-only" : LABEL);
	const picks = (path: string, plan: Plan, label: string, content: View.Content<never>, look: Options, many = false) => {
		const required = plan.start === undefined && !plan.nullable && !plan.optional;
		return form
			.picks(h.fieldset.class("min-w-0 space-y-2"), path, many ? "group" : "radiogroup", required)
			.children(form.legend(h.legend.class(name(look)), path).children(label), content, errors(path));
	};
	const labelled = (path: string, label: string, look: Options, control: View.Content<never>) =>
		h.div.class("min-w-0 grow basis-32 space-y-2").children(form.label(h.label.class(name(look)), path).children(label), control, errors(path));
	const choices = (path: string, plan: Plan, label: string, words: Choices, more: Options) => {
		const values = words.map(([value]) => value);
		const many = plan.kind === "list" || plan.kind === "many";
		live.offers.set(path, { among: values.map((value) => stored(plan, value)), must: !plan.nullable && !plan.optional });
		const { sets } = more;
		const fills = sets === undefined ? {} : { sets: (draft: unknown) => sets(values.find((value) => Equal.equals(stored(plan, value), draft))) };
		if (words.length > MOST_BUTTONS && !many) {
			const box = form
				.select(
					h.select.class(INPUT),
					path,
					values.map((value) => stored(plan, value)),
					live,
					fills,
				)
				.children(
					values.includes(null) ? null : h.option.attrs({ disabled: "", value: "-1" }).children("Choose"),
					words.map(([, word], at) => h.option.key(`${at}`).attr("value", `${at}`).children(word)),
				);
			return labelled(path, label, more, box);
		}
		const among = many ? values.map((value) => stored(plan, value)) : undefined;
		const options = words.map(([value, word], at) =>
			form.pick(h.label.key(`${at}`).class(PICK), path, stored(plan, value), word, live, among, fills).children(word),
		);
		return picks(path, plan, label, h.div.class("flex flex-wrap gap-2").children(options), more, many);
	};
	const draw: Readonly<Partial<Record<Plan["kind"], Draw>>> = {
		cases: (path, plan, label, given, more) => {
			if (plan.kind !== "cases") {
				return null;
			}
			const views = given as Readonly<Record<string, readonly [string, (fields: unknown) => View.Content<never> | View.Children<never> | null]>>;
			const at = `${path}.${plan.tag}`;
			const chosen = String(form.drafts[at]);
			const words = [...plan.cases.keys()].map((tag) => [tag, views[tag]?.[0] ?? ""] as const);
			const open = (given as Words)["null"];
			const shown = plan.cases.has(chosen) ? views[chosen]?.[1](controls(h, form, live, plan.cases.get(chosen) ?? [], `${path}.`)) : null;
			const inside = (Array.isArray(shown) ? shown : [shown]) as readonly View.Content<never>[];
			live.names.set(at, label);
			return h.div
				.class("space-y-3")
				.children(choices(at, plan, label, plan.nullable ? [[null, open ?? ""], ...words] : words, more), ...inside, errors(path));
		},
		choice: (path, plan, label, given, more) => {
			const words = given as Words;
			const values = plan.kind === "choice" ? plan.choices : [];
			const open = plan.nullable || plan.optional ? [null] : [];
			return choices(
				path,
				plan,
				label,
				[...open, ...values].map((value) => [value, words[String(value)] ?? ""]),
				more,
			);
		},
		flag: (path, _plan, label, _given, more) =>
			h.div.children(
				form.label(h.label.class("flex min-h-11 items-center gap-3 text-sm font-medium"), path).children(form.flag(h.input, path, live, more), label),
				errors(path),
			),
		list: (path, plan, label) => {
			if (plan.kind !== "list") {
				return null;
			}
			const boxes = Math.min((form.drafts[path] as readonly string[]).findLastIndex((box) => box.trim() !== "") + 2, plan.most);
			const ids = Array.from({ length: boxes }, (_, at) => `${path}.${at}`);
			return h.fieldset.class("min-w-0").children(
				h.legend.class(LABEL).children(titled(label, plan)),
				h.div.class("mt-2 flex flex-wrap gap-2").children(
					ids.map((id, at) => {
						const each = `${label} ${at + 1}`;
						live.names.set(id, each);
						return form.input(h.input.key(id).attrs({ "aria-label": each }).class(cn(INPUT, "min-w-16 flex-1")), path, plan, at);
					}),
				),
				errors(path, ...ids),
			);
		},
		many: (path, plan, label, given, more) => choices(path, plan, label, wordsIn(plan, given as Words), more),
		moment: (path, plan, label, _given, { zone = "UTC" }) =>
			h.fieldset.children(
				h.legend.class(LABEL).children(titled(label, plan)),
				h.div
					.class("mt-2 flex gap-2")
					.children(
						(["date", "time"] as const).map((part) =>
							form.moment(h.input.key(part).attr("aria-label", `${label}, ${part}`).class(INPUT), path, part, zone),
						),
					),
				errors(path),
			),
		text: (path, plan, label, _given, { autocomplete, label: look, placeholder, sets }) => {
			const attrs = { placeholder, ...(autocomplete !== undefined && { autocomplete }) };
			const box =
				("long" in plan && plan.long) || form.hasLines(path)
					? form.input(h.textarea.attr("rows", "3").class(cn(INPUT, "field-sizing-content h-auto min-h-20 py-2")), path, plan, null, { sets })
					: form.input(h.input.class(INPUT), path, plan, null, { sets });
			return labelled(path, titled(label, plan), look === undefined ? {} : { label: look }, box.attrs(attrs));
		},
	};
	const own = (path: string, plan: Plan, label: string, drawn: Drawn, look: Options) => {
		let picking = false;
		const control = drawn({
			input: (box: never) => form.input(box, path, plan),
			pick: (option: never, value: unknown, word: string) => {
				picking = true;
				return form.pick(option, path, stored(plan, value), word, live);
			},
			value: form.valueAt(path),
		});
		return picking ? picks(path, plan, titled(label, plan), control, look) : labelled(path, titled(label, plan), look, control);
	};
	return Object.fromEntries(
		group.map(([field, plan]) => {
			const path = prefix + field;
			if (plan.kind === "group") {
				return [field, controls(h, form, live, plan.fields, `${path}.`, scope)];
			}
			const control = (label: string, given?: Given, options: Options = {}) => {
				const last = inScope(options);
				live.names.set(path, label);
				if (Array.isArray(given)) {
					return choices(path, plan, label, given as Choices, last);
				}
				const worded = plan.kind === "choice" || plan.kind === "cases" || plan.kind === "many";
				return draw[plan.kind === "secret" ? "text" : plan.kind]?.(
					path,
					plan,
					label,
					given,
					worded ? last : (inScope(given as Options | undefined) ?? {}),
				);
			};
			const drawn = (label: string, by: Drawn, look: Options = {}) => {
				live.names.set(path, label);
				return own(path, plan, label, by, look);
			};
			return [field, Object.assign(control, { draw: drawn, value: form.valueAt(path) })];
		}),
	);
}

function stored(plan: Plan, value: unknown): unknown {
	return plan.kind === "list" || plan.kind === "text" ? String(value ?? "") : value;
}

function wordsIn(plan: Plan, words: Words): Choices {
	return plan.kind === "many" ? plan.choices.map((value) => [value, words[String(value)] ?? ""]) : [];
}
