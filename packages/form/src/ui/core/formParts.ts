import { Equal, Redacted } from "effect";
import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { hasFinger } from "@shivaedev/kit/pressing/hasFinger.ts";
import { FormMessage } from "#ui/core/FormMessage.ts";
import { formRef } from "#ui/core/formRef.ts";
import { addRowRef, putBackRef, rowRef } from "#ui/core/moveIntoRows.ts";
import { typedMoment } from "#ui/schema/moment.ts";
import type { TextPlan, Values } from "#ui/schema/Plan.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { holds, toggled } from "#ui/state/shownForm.ts";

type Tools = Component.PartsHelper<FormMessage, FormProps, Html.Elements>;
type Sets = ((value: unknown) => Values) | undefined;

export interface TextBox {
	readonly at?: number;
	readonly path: string;
	readonly plan: TextPlan & { readonly nullable: boolean };
	readonly saves?: boolean;
	readonly sets?: Sets;
}

export interface Pick {
	readonly among?: readonly unknown[] | undefined;
	readonly path: string;
	readonly sets?: Sets;
	readonly value: unknown;
}

function changed(path: string, value: unknown, sets: Sets) {
	return FormMessage.Changed({ also: sets?.(value) ?? {}, at: null, done: true, path, value });
}

function typedInto({ at, path, plan, sets }: TextBox, text: string) {
	const value = plan.kind === "secret" ? Redacted.make(text) : text;
	const read = plan.nullable && text.trim() === "" ? { value: null } : plan.read(value);
	return FormMessage.Changed({ also: sets !== undefined && "value" in read ? sets(read.value) : {}, at: at ?? null, done: false, path, value });
}

function textIn(drafts: Values, { at, path }: TextBox): string {
	const draft = at === undefined ? drafts[path] : itemsIn(drafts[path])[at];
	return String((Redacted.isRedacted(draft) ? Redacted.value(draft) : draft) ?? "");
}

type Built<Tag extends "input" | "textarea"> = Component.PartBuilder<View.Tags<Html.Elements, FormMessage>[Tag]>;

function asInput(box: Built<"input"> | Built<"textarea">): Built<"input">;
function asInput(box: unknown) {
	return box;
}

function idOf({ at, path }: TextBox) {
	return at === undefined ? path : `${path}.${at}`;
}

interface Shown {
	readonly isGone: (path: string) => boolean;
	readonly isSeen: (path: string) => boolean;
	readonly saving: boolean;
}

export function formParts(p: Tools, drafts: Values, { isGone, isSeen, saving }: Shown) {
	function picks(path: string, value: unknown) {
		return !isGone(path) && Equal.equals(drafts[path] ?? null, value);
	}
	return {
		adds: p.part("button", (button, path: string) => button.ref(addRowRef.at(path)).attr("type", "button").on("click", FormMessage.Added({ path }))),
		eye: p.part("button", (button, path: string) => button.attr("type", "button").on("click", FormMessage.TurnedEye({ path }))),
		flag: p.part("input", (box, path: string, sets?: Sets) =>
			box.checked(drafts[path] === true).on("change", ({ checked }) => changed(path, checked, sets)),
		),
		input: p.part(["input", "textarea"], (box, field: TextBox) =>
			asInput(box)
				.attrs({ ...field.plan.attrs, ...(isSeen(field.path) && { type: "text" }), name: idOf(field) })
				.value(textIn(drafts, field))
				.on("blur", FormMessage.Left({ id: idOf(field), path: field.path }))
				.on("change", FormMessage.Finished({ path: field.path }))
				.on("input", ({ value }) => typedInto(field, value))
				// The keyboard of a phone has no Shift to hold, so its return begins a line, as in every other chat there, and the button saves.
				.on(
					"keydown",
					({ composing, key, shift }) =>
						field.saves === true && key === "Enter" && !shift && !composing && !hasFinger() ? FormMessage.Submitted() : undefined,
					{ preventDefault: true },
				),
		),
		moment: p.part("input", (box, path: string, part: "date" | "time", zone: string) => {
			const shown = typedMoment(drafts[path], zone);
			return box
				.attrs({ name: path, type: part })
				.value(shown[part])
				.on("change", FormMessage.Finished({ path }))
				.on("input", ({ value }) => FormMessage.Changed({ also: {}, at: null, done: false, path, value: { ...shown, [part]: value } }));
		}),
		option: p.part("input", (box, { among, path, sets, value }: Pick) =>
			box
				.checked(among === undefined ? picks(path, value) : holds(drafts, path, value))
				.on("change", changed(path, among === undefined ? value : toggled(drafts, path, value, among), sets)),
		),
		putsBack: p.part("button", (button, path: string) =>
			button.ref(putBackRef.at(path)).attr("type", "button").on("click", FormMessage.PutBack({ path })),
		),
		removes: p.part("button", (button, path: string, key: string) => button.attr("type", "button").on("click", FormMessage.Removed({ key, path }))),
		root: p.part("form", (form) => form.ref(formRef).attr("novalidate", "").on("submit", FormMessage.Submitted())),
		row: p.part("div", (div, place: string) => div.ref(rowRef.at(place)).attr("role", "group")),
		// Not the button's own `disabled`, which drops the focus of whoever pressed it. A dialog stays open while something in it is busy.
		save: p.part("button", (button) =>
			button.attrs({ "aria-busy": saving ? "true" : undefined, "aria-disabled": saving ? "true" : undefined, type: "submit" }),
		),
		select: p.part("select", (select, path: string, values: readonly unknown[], sets?: Sets) =>
			select.value(String(values.findIndex((value) => picks(path, value)))).on("change", ({ value }) => changed(path, values[Number(value)], sets)),
		),
		startOver: p.part("button", (button) => button.attr("type", "button").on("click", FormMessage.StartedOver())),
	};
}
