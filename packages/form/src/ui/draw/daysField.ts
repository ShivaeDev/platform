import { Predicate } from "effect";
import type { View } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { Day, Days } from "@shivaedev/kit/calendar/Day.ts";
import { type CalendarOptions, calendarField } from "@shivaedev/kit/calendar/field.ts";
import { whenOf } from "@shivaedev/kit/calendar/whenOf.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { draftOf } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { readField } from "#ui/draw/readField.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { titled, wordsOf } from "#ui/draw/words.ts";

function daysInWords(value: unknown) {
	return Predicate.hasProperty(value, "from") && Predicate.hasProperty(value, "to")
		? whenOf(String(value.from), String(value.to))
		: whenOf(String(value));
}

function heldIn(draft: unknown) {
	return draft === "" || draft === undefined ? null : trusted<Day | Days | null>(draft);
}

// One day or a span of them in a calendar, for a field that says which days are taken.
export function daysField(drawing: Drawing, drawable: Drawable, today: string): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const {
		options: { sets, taken },
		path,
		plan,
	} = drawable;
	const several = plan.kind === "days";
	const none = plan.nullable ? null : undefined;
	function set(to: Day | Days | null) {
		return ViewMessage.Filled({ fill: { also: sets?.(to ?? none) ?? {}, path, value: draftOf(plan, to) } });
	}
	drawn.reads.set(path, daysInWords);
	if (drawing.readOnly) {
		const days = heldIn(form.draftAt(path));
		return readField(drawing, drawable, days === null ? "" : daysInWords(days));
	}
	const calendar = calendarField(h, titled(drawing, drawable), {
		...wordsOf(drawing, drawable),
		...trusted<CalendarOptions>({ taken, today }),
		onPick: (days) => set(several ? days : days.from),
		own: form.ownAt(path).flatMap((draft) => heldIn(draft) ?? []),
		several,
		value: heldIn(form.draftAt(path)),
	});
	// Always there, because a calendar that moves into another box forgets the first day of a span, and a button that goes takes the focus with it.
	return plan.nullable || plan.optional
		? Stack(h).children(calendar, Button(h, "No day", { size: "sm", variant: "ghost" }).on("click", set(null)))
		: calendar;
}
