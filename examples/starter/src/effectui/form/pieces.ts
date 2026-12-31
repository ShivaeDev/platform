import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Core } from "#effectui/form/form.ts";
import type { Group, Plan } from "#effectui/form/lower.ts";
import { buttonClass, INPUT } from "#effectui/ui.ts";

export type Parts = Core["Form"] extends Component.Headless<infer _P, infer _E, infer P, infer _R, infer _V> ? P : never;

// The styled pieces of an app. Children keep what they need in the type, because each helper is generic over them.
export function pieces<A>(h: Html.H<never>, form: Parts) {
	return {
		column: <const C extends View.Children<never>>(...children: C) => h.div.class("space-y-3").children(children),
		dirty: form.dirty,
		h,
		hint: (text: string) => h.p.attr("aria-live", "polite").class("text-muted-foreground text-sm").children(text),
		row: <const C extends View.Children<never>>(...children: C) => h.div.class("flex flex-col gap-3 sm:flex-row").children(children),
		save: (label: string, busy = "Saving…") =>
			h.button
				.class(buttonClass("default", "sm:mt-7"))
				.disabled(form.saving)
				.children(form.saving ? busy : label),
		saved: form.saved as A | null,
		saving: form.saving,
	};
}

export function leftover(form: Parts, drawn: ReadonlySet<string>): readonly string[] {
	return form.wrong.filter(([path]) => ![...drawn].some((shown) => path === shown || path.startsWith(`${shown}.`))).map(([, words]) => words);
}

export function alert<M>(h: Html.H<M>, words: readonly string[]) {
	return (
		words.length > 0
		&& h.p
			.attr("role", "alert")
			.class("text-destructive text-sm")
			.children([...new Set(words)].join(". "))
	);
}

type Words = Readonly<Record<string, string>>;
type Draw = (path: string, plan: Plan, label: string, more?: unknown) => View.Content<never> | null;

export function controls(h: Html.H<never>, form: Parts, group: Group, drawn: Set<string>, prefix = ""): Readonly<Record<string, unknown>> {
	const wrongAt = (path: string) => form.wrong.filter(([wrong]) => wrong === path || wrong.startsWith(`${path}.`)).map(([, words]) => words);
	const withUnit = (label: string, unit: string | undefined) => (unit === undefined ? label : `${label} (${unit})`);
	const choices = (path: string, plan: Plan, label: string, words: readonly (readonly [value: unknown, word: string])[]) =>
		h.div
			.attrs({ "aria-label": label, role: "group" })
			.class("space-y-2")
			.children(
				h.p.class("text-sm font-medium").children(label),
				h.div
					.class("flex gap-2")
					.children(
						words.map(([value, word]) =>
							form
								.pick(
									h.button.key(word).class("aria-pressed:bg-primary aria-pressed:text-primary-foreground rounded-md border px-3 py-2 text-sm"),
									path,
									value,
									plan.nullable,
								)
								.children(word),
						),
					),
				alert(h, wrongAt(path)),
			);
	const draw: Readonly<Partial<Record<Plan["kind"], Draw>>> = {
		cases: (path, plan, label, more) => {
			if (plan.kind !== "cases") {
				return null;
			}
			const views = more as Readonly<Record<string, readonly [string, (fields: unknown) => View.Content<never> | null]>>;
			const at = `${path}.${plan.tag}`;
			const chosen = String(form.drafts[at]);
			const words = [...plan.cases.keys()].map((tag) => [tag, views[tag]?.[0] ?? ""] as const);
			return h.div
				.class("space-y-3")
				.children(choices(at, plan, label, words), views[chosen]?.[1](controls(h, form, plan.cases.get(chosen) ?? [], drawn, `${path}.`)));
		},
		choice: (path, plan, label, words) =>
			plan.kind === "choice"
				? choices(
						path,
						plan,
						label,
						plan.choices.map((value) => [value, (words as Words)[String(value)] ?? ""]),
					)
				: null,
		flag: (path, _plan, label) =>
			h.div.children(
				form.label(h.label.class("flex items-center gap-2 text-sm font-medium"), path).children(form.flag(h.input, path), label),
				alert(h, wrongAt(path)),
			),
		// Every item has a box and one more waits empty, so adding is typing and removing is clearing.
		list: (path, plan, label) => {
			if (plan.kind !== "list") {
				return null;
			}
			const boxes = Math.min((form.drafts[path] as readonly string[]).findLastIndex((box) => box.trim() !== "") + 2, plan.most);
			return h.fieldset.children(
				h.legend.class("text-sm font-medium").children(withUnit(label, plan.item.unit)),
				h.div.class("mt-2 flex gap-2").children(
					Array.from({ length: boxes }, (_, at) =>
						form.input(
							h.input
								.key(`${at}`)
								.attrs({ "aria-label": `${label} ${at + 1}` })
								.class(INPUT),
							path,
							plan,
							at,
						),
					),
				),
				alert(h, wrongAt(path)),
			);
		},
		text: (path, plan, label, more) =>
			h.div
				.class("w-full space-y-2")
				.children(
					form.label(h.label.class("block text-sm font-medium"), path).children(withUnit(label, "unit" in plan ? plan.unit : undefined)),
					form.input(h.input.attrs({ ...(more as Words | undefined) }).class(INPUT), path, plan),
					alert(h, wrongAt(path)),
				),
	};
	return Object.fromEntries(
		group.map(([name, plan]) => {
			const path = prefix + name;
			if (plan.kind === "group") {
				return [name, controls(h, form, plan.fields, drawn, `${path}.`)];
			}
			return [
				name,
				(label: string | ((control: unknown) => View.Content<never> | null), more?: unknown) => {
					drawn.add(path);
					if (typeof label === "string") {
						return draw[plan.kind === "secret" ? "text" : plan.kind]?.(path, plan, label, more);
					}
					return label({
						error: wrongAt(path)[0],
						input: (box: never) => form.input(box, path, plan),
						pick: (button: never, value: unknown) => form.pick(button, path, value, false),
						value: form.drafts[path],
					});
				},
			];
		}),
	);
}
